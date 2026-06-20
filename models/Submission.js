const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  courseId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true,
    index: true 
  },
  
  assignmentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: true 
  },
  
  studentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  
  answer: { 
    type: String, 
    required: true,
    trim: true 
  },

  resourceUrl: { 
    type: String, 
    default: '' 
  },
  
  grade: { 
    type: String, 
    default: 'Pending',
    enum: ['Pending', 'A', 'B', 'C', 'D', 'F', 'Incomplete'] 
  },
  
  feedback: { 
    type: String, 
    default: '' 
  },

  pointsEarned: {
    type: Number,
    default: 0
  },
  
  status: {
    type: String,
    enum: ['Submitted', 'Graded', 'Returned'],
    default: 'Submitted'
  }
}, { 
  timestamps: true 
});

// Composite index: Ensures a student only submits once per assignment
// This is the key to preventing "Duplicate Key" crashes during submission
submissionSchema.index({ studentId: 1, assignmentId: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);