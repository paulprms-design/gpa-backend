const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("GPA Database Connected"))
    .catch(err => console.log("DB Connection Error:", err));

const Result = mongoose.model('Result', new mongoose.Schema({
    studentName: String, parentPhone: String, subject: String,
    ca: Number, exam: Number, total: Number, grade: String, date: { type: Date, default: Date.now }
}));

app.post('/api/results/save-and-notify', async (req, res) => {
    try {
        const { studentName, parentPhone, subject, ca, exam } = req.body;
        const total = ca + exam;
        let grade = total >= 75 ? 'A1' : total >= 70 ? 'B2' : total >= 65 ? 'B3' : total >= 50 ? 'C6' : 'F9';
        const newResult = new Result({ studentName, parentPhone, subject, ca, exam, total, grade });
        await newResult.save();
        await axios.post('https://api.ng.termii.com/api/sms/send', {
            "to": parentPhone,
            "from": "GPA-Mubi",
            "sms": `GPA MUBI: Result for ${studentName} (${subject}) is ready. Total: ${total} (${grade}). Raising Godly Seeds!`,
            "type": "plain",
            "channel": "generic",
            "api_key": process.env.TERMII_API_KEY
        });
        res.json({ success: true, grade, total });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
