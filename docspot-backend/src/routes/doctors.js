const express = require('express');
const router = express.Router();
const {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getStats
} = require('../controllers/doctorController');
const { authMiddleware, adminOnly } = require('../middleware/auth');

// Public routes
router.get('/',        getAllDoctors);   // GET /api/doctors?q=&specialty=&area=&availability=
router.get('/stats',   authMiddleware, adminOnly, getStats); // Admin stats
router.get('/:id',     getDoctorById);  // GET /api/doctors/1

// Protected — admin only
router.post('/',       authMiddleware, adminOnly, createDoctor);  // Add doctor
router.put('/:id',     authMiddleware, adminOnly, updateDoctor);  // Edit doctor
router.delete('/:id',  authMiddleware, adminOnly, deleteDoctor);  // Delete doctor

module.exports = router;
