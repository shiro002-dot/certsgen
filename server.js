const fs = require('fs');
const express = require('express');
const bodyParser = require('body-parser');
const puppeteer = require('puppeteer');
const path = require('path');

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));

// Serve the form page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Handle form submission
app.post('/generate', async (req, res) => {
  const { name, course, date } = req.body;

  // Load the certificate template
  let html = fs.readFileSync(path.join(__dirname, 'certificate-template.html'), 'utf8');

  // Replace placeholders
  html = html
    .replace('{{name}}', name)
    .replace('{{course}}', course)
    .replace('{{date}}', date);

  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
		format: 'A4',
		landscape: true,              // ✅ This makes it landscape
		printBackground: true
	});

    await browser.close();

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name.replace(/\s+/g, '_')}_certificate.pdf"`,
      'Content-Length': pdfBuffer.length
    });

    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF Generation Failed:', error);
    res.status(500).send('Error generating certificate.');
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});