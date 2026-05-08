require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

// Middleware
app.use(cors());
app.use(express.json());

// Logger sederhana untuk semua request
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// ─── Endpoint: POST /api/chat ────────────────────────────────────────────────
// Body: { history: [ { role, parts: [{ text }] }, ... ] }
// Returns: { reply: "..." }
app.post('/api/chat', async (req, res) => {
    console.log('📩 Request masuk ke /api/chat');
    const { history } = req.body;

    if (!history || !Array.isArray(history)) {
        console.error('❌ History tidak valid');
        return res.status(400).json({ error: 'Invalid request: history harus berupa array.' });
    }

    if (!API_KEY) {
        console.error('❌ GEMINI_API_KEY tidak ditemukan!');
        return res.status(500).json({ error: 'Server belum dikonfigurasi dengan API Key.' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    try {
        console.log('📡 Mengirim request ke Gemini API...');
        const geminiRes = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: history,
                generationConfig: {
                    temperature: 0.9,
                    maxOutputTokens: 2048
                }
            })
        });

        const data = await geminiRes.json();

        if (data.error) {
            console.error('❌ Gemini API error:', data.error);
            return res.status(data.error.code || 502).json({ error: data.error.message });
        }

        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || '(tidak ada respons)';
        console.log('✅ AI merespons successfully');
        res.json({ reply });

    } catch (err) {
        console.error('❌ Fetch error:', err.message);
        res.status(500).json({ error: 'Gagal terhubung ke Gemini API: ' + err.message });
    }
});

// ─── Endpoint: GET /api/generate-image ───────────────────────────────────────
// Query: ?prompt=...
// Returns: Image blob or URL
app.get('/api/generate-image', async (req, res) => {
    const { prompt } = req.query;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    console.log(`🎨 Generate Image request: "${prompt}"`);
    // Menggunakan Pollinations AI yang lebih stabil
    const targetUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`;

    try {
        console.log(`📡 Fetching image from: ${targetUrl}`);
        const response = await fetch(targetUrl);
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`External API error: ${response.status} - ${errorText}`);
        }

        const buffer = await response.buffer();
        const contentType = response.headers.get("content-type") || 'image/png';
        
        console.log(`✅ Image received, size: ${buffer.length} bytes, type: ${contentType}`);
        
        res.setHeader('Content-Type', contentType);
        res.send(buffer);

    } catch (err) {
        console.error('❌ Image Gen error:', err.message);
        res.status(500).json({ error: 'Gagal generate gambar: ' + err.message });
    }
});

// ─── Serve HTML Pages ────────────────────────────────────────────────────────
app.get('/image.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'image.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Fallback for any other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ─── Start Server ─────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`✅ Server berjalan di http://localhost:${PORT}`);
        console.log(`🤖 Model: ${MODEL}`);
        if (!API_KEY) {
            console.warn('⚠️  PERINGATAN: GEMINI_API_KEY tidak ditemukan! Buat file .env terlebih dahulu.');
        }
    });
}

module.exports = app;
