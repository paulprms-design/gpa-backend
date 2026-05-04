const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

mongoose.connect(process.env.MONGO_URI);

// --- SCHEMAS ---

// 1. Student & Performance (Linked to Teacher)
const StudentSchema = new mongoose.Schema({
    studentId: String, name: String, parentPhone: String, 
    class: String, teacherId: String
});
const Student = mongoose.model('Student', StudentSchema);

const Result = mongoose.model('Result', new mongoose.Schema({
    studentId: String, subject: String, ca: Number, exam: Number, total: Number, grade: String, teacherRemark: String, date: { type: Date, default: Date.now }
}));

// 2. Financials & Items (Bursar)
const Payment = mongoose.model('Payment', new mongoose.Schema({
    studentId: String, amountPaid: Number, balance: Number, purpose: String, date: { type: Date, default: Date.now }
}));

const Inventory = mongoose.model('Inventory', new mongoose.Schema({
    studentId: String, item: String, quantity: Number, status: String, date: { type: Date, default: Date.now }
}));

// 3. Feedback & Communication
const Feedback = mongoose.model('Feedback', new mongoose.Schema({
    from: String, to: String, message: String, type: String, // Complaint, Feedback, Kid-Report
    studentId: String, status: { type: String, default: 'Pending' }, date: { type: Date, default: Date.now }
}));

// --- ROUTES ---

// Login logic based on Phone Number or ID
app.post('/api/login', async (req, res) => {
    const { id } = req.body;
    // For Mubi simplicity: Proprietor=1, Bursar=2, Teacher=3, Parent=StudentId
    let role = "Parent";
    if(id === "admin") role = "Proprietor";
    if(id === "bursar") role = "Bursar";
    if(id.startsWith("T-")) role = "Teacher";
    res.json({ role, id });
});

// Parent view: Get everything for one child
app.get('/api/parent/child-summary/:sid', async (req, res) => {
    const sid = req.params.sid;
    const performance = await Result.find({ studentId: sid });
    const payments = await Payment.find({ studentId: sid });
    const items = await Inventory.find({ studentId: sid });
    const complaints = await Feedback.find({ studentId: sid });
    res.json({ performance, payments, items, complaints });
});

// Post Feedback
app.post('/api/feedback', async (req, res) => {
    const fb = new Feedback(req.body);
    await fb.save();
    res.json(fb);
});

// Get all feedback for Proprietor
app.get('/api/proprietor/feedback', async (req, res) => {
    const data = await Feedback.find().sort({ date: -1 });
    res.json(data);
});

app.listen(process.env.PORT || 5000);
