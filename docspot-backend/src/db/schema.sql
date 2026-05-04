-- DocSpot Database Schema
-- Run this file once to create all tables: psql -U postgres -d docspot -f schema.sql

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS contact_messages CASCADE;
DROP TABLE IF EXISTS doctor_schedule CASCADE;
DROP TABLE IF EXISTS doctor_education CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  phone       VARCHAR(20),
  role        VARCHAR(20) NOT NULL DEFAULT 'patient'
                CHECK (role IN ('patient', 'admin')),
  created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- DOCTORS TABLE
-- ============================================================
CREATE TABLE doctors (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  specialty    VARCHAR(100) NOT NULL,
  hospital     VARCHAR(200),
  area         VARCHAR(100),
  fee          INTEGER NOT NULL DEFAULT 0,    -- stored in BDT (taka)
  experience   INTEGER NOT NULL DEFAULT 0,    -- in years
  availability VARCHAR(50) DEFAULT 'Available Today',
  about        TEXT,
  avatar       VARCHAR(10),                   -- Bangla initial letter
  avatar_bg    VARCHAR(20) DEFAULT '#e8f4ef',
  avatar_color VARCHAR(20) DEFAULT '#1a6647',
  status       VARCHAR(20) DEFAULT 'active'
                 CHECK (status IN ('active', 'pending', 'inactive')),
  created_at   TIMESTAMP DEFAULT NOW(),
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- DOCTOR TAGS (specialties / keywords)
-- ============================================================
CREATE TABLE doctor_tags (
  id        SERIAL PRIMARY KEY,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  tag       VARCHAR(100) NOT NULL
);

-- ============================================================
-- DOCTOR EDUCATION
-- ============================================================
CREATE TABLE doctor_education (
  id          SERIAL PRIMARY KEY,
  doctor_id   INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  degree      VARCHAR(200) NOT NULL,
  institution VARCHAR(300) NOT NULL,
  sort_order  INTEGER DEFAULT 0
);

-- ============================================================
-- DOCTOR WEEKLY SCHEDULE
-- ============================================================
CREATE TABLE doctor_schedule (
  id        SERIAL PRIMARY KEY,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day       VARCHAR(10) NOT NULL
              CHECK (day IN ('Sat','Sun','Mon','Tue','Wed','Thu','Fri')),
  time      VARCHAR(50) NOT NULL DEFAULT 'Closed'
);

-- ============================================================
-- CONTACT / LISTING REQUEST MESSAGES
-- ============================================================
CREATE TABLE contact_messages (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(150) NOT NULL,
  email      VARCHAR(150),
  phone      VARCHAR(20),
  specialty  VARCHAR(100),
  message    TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- INDEXES for faster queries
-- ============================================================
CREATE INDEX idx_doctors_specialty  ON doctors(specialty);
CREATE INDEX idx_doctors_area       ON doctors(area);
CREATE INDEX idx_doctors_status     ON doctors(status);
CREATE INDEX idx_doctor_tags_did    ON doctor_tags(doctor_id);
CREATE INDEX idx_doctor_edu_did     ON doctor_education(doctor_id);
CREATE INDEX idx_doctor_sched_did   ON doctor_schedule(doctor_id);

-- ============================================================
-- SEED DATA — Default admin user
-- password: admin123  (bcrypt hash)
-- ============================================================
INSERT INTO users (name, email, password, role)
VALUES (
  'DocSpot Admin',
  'admin@docspot.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lihO',
  'admin'
);

-- ============================================================
-- SEED DATA — Sample doctors from frontend
-- ============================================================
INSERT INTO doctors (name, specialty, hospital, area, fee, experience, availability, about, avatar, avatar_bg, avatar_color, status)
VALUES
('Dr. Rahim Uddin Ahmed', 'Cardiology', 'Chittagong Medical College Hospital', 'Nasirabad', 800, 18, 'Available Today',
 'Dr. Rahim Uddin Ahmed is a senior cardiologist with 18 years of experience treating complex cardiovascular conditions at Chittagong Medical College Hospital. He completed his MBBS from Chittagong Medical College and MD (Cardiology) from BSMMU. He is known for his expertise in interventional cardiology and has performed over 800 angioplasties.',
 'ড', '#e8f4ef', '#1a6647', 'active'),

('Dr. Sultana Begum', 'Pediatrics', 'Chittagong Maa O Shishu Hospital', 'Agrabad', 600, 12, 'Available Today',
 'Dr. Sultana Begum is a compassionate pediatrician dedicated to the health and wellbeing of children from newborns to teenagers. With 12 years of experience, she specializes in neonatal care and childhood vaccinations.',
 'স', '#fef3e8', '#b45309', 'active'),

('Dr. Karim Chowdhury', 'Neurology', 'Park View Hospital', 'GEC Circle', 1000, 15, 'Tomorrow',
 'Dr. Karim Chowdhury is one of Chittagong''s most respected neurologists with 15 years of clinical experience. He specializes in stroke management and epilepsy treatment.',
 'ক', '#f0e8fe', '#7c3aed', 'active'),

('Dr. Nasrin Akter', 'Gynecology', 'Holy Crescent Hospital', 'Panchlaish', 700, 10, 'Available Today',
 'Dr. Nasrin Akter is a highly skilled gynecologist and obstetrician at Holy Crescent Hospital. She has helped thousands of women through pregnancy, childbirth, and complex gynecological conditions.',
 'ন', '#fee8e8', '#c94040', 'active'),

('Dr. Hasan Mahmud', 'Orthopedics', 'Chittagong General Hospital', 'Chawkbazar', 900, 20, 'Available Today',
 'Dr. Hasan Mahmud is a veteran orthopedic surgeon with two decades of surgical experience. He has performed over 1,500 joint replacement surgeries.',
 'হ', '#e8f4ef', '#1a6647', 'active'),

('Dr. Farida Islam', 'Dermatology', 'Max Hospital', 'Agrabad', 600, 8, 'Tomorrow',
 'Dr. Farida Islam is a modern dermatologist who combines clinical expertise with the latest cosmetic and laser procedures.',
 'ফ', '#e8effe', '#3a5aed', 'pending');

-- Tags for Doctor 1
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(1,'Heart Disease'),(1,'ECG'),(1,'Hypertension'),(1,'Angiography'),(1,'Pacemaker');

-- Tags for Doctor 2
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(2,'Child Health'),(2,'Vaccination'),(2,'Neonatal'),(2,'Fever'),(2,'Respiratory');

-- Tags for Doctor 3
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(3,'Stroke'),(3,'Epilepsy'),(3,'Migraine'),(3,'Parkinson''s'),(3,'Neuropathy');

-- Tags for Doctor 4
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(4,'Obstetrics'),(4,'IVF'),(4,'Women''s Health'),(4,'PCOS'),(4,'Laparoscopy');

-- Tags for Doctor 5
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(5,'Joint Replacement'),(5,'Spine'),(5,'Sports Injury'),(5,'Fracture'),(5,'Arthritis');

-- Tags for Doctor 6
INSERT INTO doctor_tags (doctor_id, tag) VALUES
(6,'Skin Care'),(6,'Acne'),(6,'Hair Loss'),(6,'Eczema'),(6,'Laser Treatment');

-- Education for Doctor 1
INSERT INTO doctor_education (doctor_id, degree, institution, sort_order) VALUES
(1,'MBBS','Chittagong Medical College, 2001',1),
(1,'MD (Cardiology)','BSMMU, Dhaka, 2006',2),
(1,'Fellowship in Interventional Cardiology','Apollo Hospitals, India, 2008',3);

-- Education for Doctor 2
INSERT INTO doctor_education (doctor_id, degree, institution, sort_order) VALUES
(2,'MBBS','Chittagong Medical College, 2008',1),
(2,'DCH (Diploma in Child Health)','BCPS, Dhaka, 2012',2),
(2,'MD (Pediatrics)','BSMMU, Dhaka, 2015',3);

-- Schedule for Doctor 1
INSERT INTO doctor_schedule (doctor_id, day, time) VALUES
(1,'Sat','5pm–8pm'),(1,'Sun','5pm–8pm'),(1,'Mon','Closed'),
(1,'Tue','5pm–8pm'),(1,'Wed','5pm–8pm'),(1,'Thu','10am–1pm'),(1,'Fri','Closed');

-- Schedule for Doctor 2
INSERT INTO doctor_schedule (doctor_id, day, time) VALUES
(2,'Sat','4pm–7pm'),(2,'Sun','4pm–7pm'),(2,'Mon','4pm–7pm'),
(2,'Tue','Closed'),(2,'Wed','4pm–7pm'),(2,'Thu','4pm–7pm'),(2,'Fri','Closed');
