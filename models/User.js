const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); 

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'instructor'], default: 'student' },
  enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  completedVideos: [{ type: mongoose.Schema.Types.ObjectId }],
  learningStreak: { type: Number, default: 0 },
  lastActiveDate: { type: Date, default: null },
  totalPoints: { type: Number, default: 0 },
  completedAssignments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Submission' }]
}, { timestamps: true });

// --- HELPER METHOD: COMPARE PASSWORDS ---
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);