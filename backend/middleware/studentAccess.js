const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");

async function getAccessibleStudent(user, studentId) {
  const student = await User.findById(studentId).select("_id role");
  if (!student || !["student", "user"].includes(student.role)) return null;
  if (user.role === "admin") return student;
  if (user.role !== "trainer") return null;
  const profile = await StudentProfile.findOne({ user: student._id }).select("trainerId");
  if (profile?.trainerId?.toString() !== user.id) return null;
  return student;
}

async function requireStudentAccess(req, res, studentId) {
  const student = await getAccessibleStudent(req.user, studentId);
  if (!student) {
    res.status(403).json({ message: "Немає доступу до даних цього клієнта" });
    return null;
  }
  return student;
}

module.exports = { getAccessibleStudent, requireStudentAccess };
