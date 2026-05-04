const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json({ limit: '10mb' })); // Increased limit for picture uploads
app.use(cors());

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("GPA Database Connected"))
    .catch(err => console.log("DB Connection Error:", err));

// --- SCHEMAS ---
const Result = mongoose.model('Result', new mongoose.Schema({
    studentName: String, parentPhone: String, subject: String,
    ca: Number, exam: Number, total: Number, grade: String, date: { type: Date, default: Date.now }
}));

const Announcement = mongoose.model('Announcement', new mongoose.Schema({
    title: String, msg: String, date: { type: Date, default: Date.now }
}));

const Gallery = mongoose.model('Gallery', new mongoose.Schema({
    image: String, // Stored as Base64 string
    date: { type: Date, default: Date.now }
}));

// --- ROUTES ---

// Save Result & Send SMS
app.post('/api/results/save-and-notify', async (req, res) => {
    try {
        const { studentName, parentPhone, subject, ca, exam } = req.body;
        const total = parseInt(ca) + parseInt(exam);
        let grade = total >= 75 ? 'A1' : total >= 70 ? 'B2' : total >= 65 ? 'B3' : total >= 50 ? 'C6' : 'F9';
        const newResult = new Result({ studentName, parentPhone, subject, ca, exam, total, grade });
        await newResult.save();
        await axios.post('https://api.ng.termii.com/api/sms/send', {
            "to": parentPhone, "from": "GPA-Mubi",
            "sms": `GPA MUBI: Result for ${studentName} is ready. Total: ${total} (${grade}).`,
            "type": "plain", "channel": "generic", "api_key": process.env.TERMII_API_KEY
        });
        res.json({ success: true, grade, total });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// Announcements
app.get('/api/announcements', async (req, res) => {
    const data = await Announcement.find().sort({ date: -1 });
    res.json(data);
});
app.post('/api/announcements', async (req, res) => {
    const newItem = new Announcement(req.body);
    await newItem.save();
    res.json(newItem);
});

// Gallery
app.get('/api/gallery', async (req, res) => {
    const data = await Gallery.find().sort({ date: -1 });
    res.json(data);
});
app.post('/api/gallery', async (req, res) => {
    const newItem = new Gallery(req.body);
    await newItem.save();
    res.json(newItem);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
