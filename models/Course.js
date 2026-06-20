const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
  duration: { type: String, default: "0:00" }, 
  order: { type: Number, default: 0 }          
});

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  dueDate: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String, enum: ['pdf', 'link', 'github', 'document'], default: 'link' }
});

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, index: true },
  description: { type: String, required: true },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accessCode: { type: String, required: true, unique: true }, // Logic moved to controller
  thumbnailUrl: { type: String, default: '' },
  videos: [videoSchema],
  assignments: [assignmentSchema],
  announcements: [announcementSchema], 
  resources: [resourceSchema],
  category: { type: String, default: 'General' },
  difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' }
}, { timestamps: true });

courseSchema.virtual('stats').get(function() {
  return {
    videoCount: this.videos.length,
    assignmentCount: this.assignments.length,
    announcementCount: this.announcements.length,
    resourceCount: this.resources.length
  };
});

courseSchema.set('toJSON', { virtuals: true });
courseSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Course', courseSchema);