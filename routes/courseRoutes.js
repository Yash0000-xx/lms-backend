const express = require('express');
const Course = require('../models/Course');
const User = require('../models/User'); 
const Submission = require('../models/Submission');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();
const getUserId = (user) => user.id || user._id;

// 1. INSTRUCTOR: CREATE A NEW COURSE
router.post('/create', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    // Generate code and ensure it is UPPERCASE here
    const generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const newCourse = new Course({ 
      title: req.body.title, 
      description: req.body.description, 
      instructor: getUserId(req.user),
      accessCode: generatedCode, // Already uppercase
      thumbnailUrl: req.body.thumbnailUrl || ''
    });
    
    await newCourse.save();
    res.status(201).json({ message: 'Course created successfully!', course: newCourse });
  } catch (error) { 
    console.error('Create Course Error:', error);
    res.status(500).json({ message: 'Error creating course' }); 
  }
});

// [ALL OTHER ROUTES REMAIN THE SAME - ONLY CHANGED /create ABOVE]
// 2. INSTRUCTOR: GET MY COURSES
router.get('/my-courses', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const courses = await Course.find({ instructor: getUserId(req.user) }).sort({ createdAt: -1 });
    res.status(200).json(courses);
  } catch (error) { res.status(500).json({ message: 'Error fetching courses' }); }
});

// 3. STUDENT: JOIN A COURSE
router.post('/join', verifyToken, authorizeRole('student'), async (req, res) => {
  try {
    if (!req.body.accessCode) return res.status(400).json({ message: 'Access code required.' });
    const course = await Course.findOne({ accessCode: req.body.accessCode.toUpperCase() });
    if (!course) return res.status(404).json({ message: 'Invalid Access Code.' });
    const user = await User.findById(getUserId(req.user));
    if (user.enrolledCourses.includes(course._id)) return res.status(400).json({ message: 'Already enrolled.' });
    user.enrolledCourses.push(course._id);
    await user.save();
    res.status(200).json({ message: `Successfully joined: ${course.title}!` });
  } catch (error) { res.status(500).json({ message: 'Error joining course' }); }
});

// 4. STUDENT: ENROLLED
router.get('/enrolled', verifyToken, authorizeRole('student'), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req.user)).populate('enrolledCourses');
    res.status(200).json(user.enrolledCourses || []);
  } catch (error) { res.status(500).json({ message: 'Error fetching enrolled' }); }
});

// 5. STUDENT: STATS
router.get('/student-stats', verifyToken, authorizeRole('student'), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req.user));
    res.status(200).json({ learningStreak: user.learningStreak || 0, totalPoints: user.totalPoints || 0, completedVideosCount: user.completedVideos.length || 0 });
  } catch (error) { res.status(500).json({ message: 'Error fetching stats' }); }
});

// 6. INSTRUCTOR: ADD VIDEO
router.post('/:courseId/videos', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course || course.instructor.toString() !== getUserId(req.user)) return res.status(403).json({ message: 'Unauthorized.' });
    course.videos.push({ title: req.body.title, url: req.body.url });
    await course.save();
    res.status(200).json({ message: 'Video added!', course });
  } catch (error) { res.status(500).json({ message: 'Error adding video' }); }
});

// 7. INSTRUCTOR: ANNOUNCEMENT
router.post('/:courseId/announcements', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course || course.instructor.toString() !== getUserId(req.user)) return res.status(403).json({ message: 'Unauthorized.' });
    course.announcements.push({ title: req.body.title, message: req.body.message });
    await course.save();
    res.status(200).json({ message: 'Announcement broadcasted!' });
  } catch (error) { res.status(500).json({ message: 'Error broadcasting.' }); }
});

// 8. INSTRUCTOR: RESOURCE
router.post('/:courseId/resources', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course || course.instructor.toString() !== getUserId(req.user)) return res.status(403).json({ message: 'Unauthorized.' });
    course.resources.push({ title: req.body.title, url: req.body.url, type: req.body.type || 'link' });
    await course.save();
    res.status(200).json({ message: 'Resource added!' });
  } catch (error) { res.status(500).json({ message: 'Error adding resource.' }); }
});

// 9. STUDENT: PROGRESS
router.get('/my-progress', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(getUserId(req.user));
    res.status(200).json(user.completedVideos || []);
  } catch (error) { res.status(500).json({ message: 'Error fetching progress' }); }
});

router.post('/video/:videoId/complete', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(getUserId(req.user));
    if (!user.completedVideos.includes(req.params.videoId)) {
      user.completedVideos.push(req.params.videoId);
      user.lastActiveDate = new Date();
      await user.save();
    }
    res.status(200).json(user.completedVideos);
  } catch (error) { res.status(500).json({ message: 'Error updating progress' }); }
});

// 10. INSTRUCTOR: ASSIGNMENT
router.post('/:courseId/assignments', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    course.assignments.push({ title: req.body.title, description: req.body.description, dueDate: req.body.dueDate });
    await course.save();
    res.status(200).json({ message: 'Assignment added!' });
  } catch (error) { res.status(500).json({ message: 'Error adding assignment' }); }
});

// 11. STUDENT: SUBMIT ASSIGNMENT
router.post('/:courseId/assignments/:assignmentId/submit', verifyToken, authorizeRole(['student', 'instructor']), async (req, res) => {
  try {
    const studentId = getUserId(req.user);
    await Submission.findOneAndUpdate({ studentId, assignmentId: req.params.assignmentId }, { courseId: req.params.courseId, answer: req.body.answer, resourceUrl: req.body.resourceUrl || '', status: 'Submitted', grade: 'Pending' }, { upsert: true, returnDocument: 'after' });
    res.status(200).json({ message: 'Assignment submitted successfully!' });
  } catch (error) { res.status(500).json({ message: 'Server error during submission.' }); }
});

// 12. INSTRUCTOR: SUBMISSIONS
router.get('/:courseId/submissions', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const submissions = await Submission.find({ courseId: req.params.courseId }).populate('studentId', 'name');
    res.status(200).json(submissions);
  } catch (error) { res.status(500).json({ message: 'Error fetching submissions' }); }
});

// 13. INSTRUCTOR: GRADE
router.post('/submissions/:submissionId/grade', verifyToken, authorizeRole('instructor'), async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.submissionId);
    submission.grade = req.body.grade;
    submission.feedback = req.body.feedback || '';     
    submission.pointsEarned = req.body.pointsEarned || 0; 
    submission.status = 'Graded'; 
    await submission.save();
    if (req.body.pointsEarned > 0) {
      const student = await User.findById(submission.studentId);
      student.totalPoints = (student.totalPoints || 0) + Number(req.body.pointsEarned);
      await student.save();
    }
    res.status(200).json({ message: 'Grade and points saved!' });
  } catch (error) { res.status(500).json({ message: 'Error grading submission' }); }
});

// 14. STUDENT: CERTIFICATE
router.get('/:courseId/certificate-status', verifyToken, authorizeRole(['student', 'instructor']), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
    const user = await User.findById(getUserId(req.user));
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    // 1. Check Videos
    const hasCompletedAllVideos = course.videos.length > 0 && 
                                  course.videos.every(v => user.completedVideos.includes(v._id.toString()));

    // 2. Check Assignments
    const submissions = await Submission.find({ courseId: req.params.courseId, studentId: getUserId(req.user) });
    
    let passedAllAssignments = true;
    if (course.assignments.length > 0) {
      passedAllAssignments = course.assignments.every(assignment => {
        const sub = submissions.find(s => s.assignmentId.toString() === assignment._id.toString());
        // Condition: Submission must exist, be graded, and not be 'F' or 'Pending'
        return sub && sub.status === 'Graded' && sub.grade !== 'F' && sub.grade !== 'Pending';
      });
    }

    // --- TRUTH DETECTOR LOGS ---
    console.log("--- CERTIFICATE CHECK ---");
    console.log("Videos required:", course.videos.length, "| Videos completed:", user.completedVideos.length);
    console.log("Assignments required:", course.assignments.length, "| Submissions found:", submissions.length);
    console.log("Condition 1 (Videos):", hasCompletedAllVideos);
    console.log("Condition 2 (Assignments):", passedAllAssignments);

    if (hasCompletedAllVideos && passedAllAssignments) {
      res.status(200).json({ eligible: true, studentName: user.name, courseName: course.title, instructorName: course.instructor?.name || '3Skill Expert', issueDate: new Date() });
    } else {
      res.status(200).json({ eligible: false, message: 'Achieve 100% completion and pass assignments.' });
    }
  } catch (error) { res.status(500).json({ message: 'Error checking certificate' }); }
});

// 15. GET SINGLE
router.get('/:courseId', verifyToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    res.status(200).json(course);
  } catch (error) { res.status(500).json({ message: 'Error fetching course' }); }
});

module.exports = router;