const pool = require('../db/pool');

// Helper: fetch tags, education, schedule for a doctor
async function getDoctorDetails(doctorId) {
  const [tagsRes, eduRes, schedRes] = await Promise.all([
    pool.query('SELECT tag FROM doctor_tags WHERE doctor_id = $1', [doctorId]),
    pool.query('SELECT degree, institution FROM doctor_education WHERE doctor_id = $1 ORDER BY sort_order', [doctorId]),
    pool.query('SELECT day, time FROM doctor_schedule WHERE doctor_id = $1 ORDER BY CASE day WHEN \'Sat\' THEN 1 WHEN \'Sun\' THEN 2 WHEN \'Mon\' THEN 3 WHEN \'Tue\' THEN 4 WHEN \'Wed\' THEN 5 WHEN \'Thu\' THEN 6 WHEN \'Fri\' THEN 7 END', [doctorId]),
  ]);
  return {
    tags: tagsRes.rows.map(r => r.tag),
    education: eduRes.rows,
    schedule: schedRes.rows,
  };
}

// GET /api/doctors — list all doctors with optional filters
async function getAllDoctors(req, res) {
  const { q, specialty, area, availability, status } = req.query;

  let query = `
    SELECT d.*, 
      ARRAY(SELECT tag FROM doctor_tags WHERE doctor_id = d.id) AS tags
    FROM doctors d
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 1;

  // Status filter (default to active for public)
  const statusFilter = status || 'active';
  query += ` AND d.status = $${paramCount++}`;
  params.push(statusFilter);

  if (specialty) {
    query += ` AND d.specialty ILIKE $${paramCount++}`;
    params.push(`%${specialty}%`);
  }

  if (area) {
    query += ` AND d.area ILIKE $${paramCount++}`;
    params.push(`%${area}%`);
  }

  if (availability) {
    query += ` AND d.availability ILIKE $${paramCount++}`;
    params.push(`%${availability}%`);
  }

  if (q) {
    query += ` AND (
      d.name ILIKE $${paramCount} OR
      d.specialty ILIKE $${paramCount} OR
      d.hospital ILIKE $${paramCount} OR
      EXISTS (SELECT 1 FROM doctor_tags dt WHERE dt.doctor_id = d.id AND dt.tag ILIKE $${paramCount})
    )`;
    params.push(`%${q}%`);
    paramCount++;
  }

  query += ' ORDER BY d.id ASC';

  try {
    const result = await pool.query(query, params);
    res.json({
      count: result.rows.length,
      doctors: result.rows
    });
  } catch (err) {
    console.error('GetAllDoctors error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

// GET /api/doctors/:id — get single doctor with full details
async function getDoctorById(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query('SELECT * FROM doctors WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found.' });
    }

    const doctor = result.rows[0];
    const details = await getDoctorDetails(doctor.id);

    res.json({ ...doctor, ...details });
  } catch (err) {
    console.error('GetDoctorById error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

// POST /api/doctors — add new doctor (admin only)
async function createDoctor(req, res) {
  const {
    name, specialty, hospital, area, fee, experience,
    availability, about, avatar, avatar_bg, avatar_color,
    status, tags, education, schedule
  } = req.body;

  if (!name || !specialty) {
    return res.status(400).json({ error: 'Name and specialty are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert doctor
    const docResult = await client.query(
      `INSERT INTO doctors
        (name, specialty, hospital, area, fee, experience, availability, about, avatar, avatar_bg, avatar_color, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        name, specialty, hospital || null, area || null,
        fee || 0, experience || 0, availability || 'Available Today',
        about || null, avatar || null,
        avatar_bg || '#e8f4ef', avatar_color || '#1a6647',
        status || 'pending'
      ]
    );
    const doctor = docResult.rows[0];

    // Insert tags
    if (tags && tags.length > 0) {
      for (const tag of tags) {
        await client.query('INSERT INTO doctor_tags (doctor_id, tag) VALUES ($1, $2)', [doctor.id, tag]);
      }
    }

    // Insert education
    if (education && education.length > 0) {
      for (let i = 0; i < education.length; i++) {
        await client.query(
          'INSERT INTO doctor_education (doctor_id, degree, institution, sort_order) VALUES ($1,$2,$3,$4)',
          [doctor.id, education[i].degree, education[i].institution, i + 1]
        );
      }
    }

    // Insert schedule
    if (schedule && schedule.length > 0) {
      for (const s of schedule) {
        await client.query(
          'INSERT INTO doctor_schedule (doctor_id, day, time) VALUES ($1,$2,$3)',
          [doctor.id, s.day, s.time]
        );
      }
    }

    await client.query('COMMIT');

    const details = await getDoctorDetails(doctor.id);
    res.status(201).json({ message: 'Doctor created successfully.', doctor: { ...doctor, ...details } });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('CreateDoctor error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  } finally {
    client.release();
  }
}

// PUT /api/doctors/:id — update doctor (admin only)
async function updateDoctor(req, res) {
  const { id } = req.params;
  const {
    name, specialty, hospital, area, fee, experience,
    availability, about, avatar, avatar_bg, avatar_color,
    status, tags, education, schedule
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check doctor exists
    const existing = await client.query('SELECT id FROM doctors WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Doctor not found.' });
    }

    // Update doctor row
    await client.query(
      `UPDATE doctors SET
        name=$1, specialty=$2, hospital=$3, area=$4, fee=$5, experience=$6,
        availability=$7, about=$8, avatar=$9, avatar_bg=$10, avatar_color=$11,
        status=$12, updated_at=NOW()
       WHERE id=$13`,
      [
        name, specialty, hospital, area, fee, experience,
        availability, about, avatar, avatar_bg, avatar_color, status, id
      ]
    );

    // Replace tags
    if (tags !== undefined) {
      await client.query('DELETE FROM doctor_tags WHERE doctor_id = $1', [id]);
      for (const tag of tags) {
        await client.query('INSERT INTO doctor_tags (doctor_id, tag) VALUES ($1,$2)', [id, tag]);
      }
    }

    // Replace education
    if (education !== undefined) {
      await client.query('DELETE FROM doctor_education WHERE doctor_id = $1', [id]);
      for (let i = 0; i < education.length; i++) {
        await client.query(
          'INSERT INTO doctor_education (doctor_id, degree, institution, sort_order) VALUES ($1,$2,$3,$4)',
          [id, education[i].degree, education[i].institution, i + 1]
        );
      }
    }

    // Replace schedule
    if (schedule !== undefined) {
      await client.query('DELETE FROM doctor_schedule WHERE doctor_id = $1', [id]);
      for (const s of schedule) {
        await client.query(
          'INSERT INTO doctor_schedule (doctor_id, day, time) VALUES ($1,$2,$3)',
          [id, s.day, s.time]
        );
      }
    }

    await client.query('COMMIT');

    const doctorRes = await pool.query('SELECT * FROM doctors WHERE id = $1', [id]);
    const details = await getDoctorDetails(parseInt(id));
    res.json({ message: 'Doctor updated successfully.', doctor: { ...doctorRes.rows[0], ...details } });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('UpdateDoctor error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  } finally {
    client.release();
  }
}

// DELETE /api/doctors/:id — delete doctor (admin only)
async function deleteDoctor(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query('DELETE FROM doctors WHERE id = $1 RETURNING id, name', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found.' });
    }
    res.json({ message: `Dr. ${result.rows[0].name} removed successfully.` });
  } catch (err) {
    console.error('DeleteDoctor error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

// GET /api/doctors/stats — summary stats for admin dashboard
async function getStats(req, res) {
  try {
    const [totalRes, activeRes, pendingRes, specialtiesRes] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM doctors'),
      pool.query("SELECT COUNT(*) FROM doctors WHERE status='active'"),
      pool.query("SELECT COUNT(*) FROM doctors WHERE status='pending'"),
      pool.query('SELECT specialty, COUNT(*) as count FROM doctors GROUP BY specialty ORDER BY count DESC'),
    ]);

    res.json({
      total: parseInt(totalRes.rows[0].count),
      active: parseInt(activeRes.rows[0].count),
      pending: parseInt(pendingRes.rows[0].count),
      bySpecialty: specialtiesRes.rows
    });
  } catch (err) {
    console.error('GetStats error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

module.exports = { getAllDoctors, getDoctorById, createDoctor, updateDoctor, deleteDoctor, getStats };
