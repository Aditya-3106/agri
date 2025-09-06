const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

// @route   POST /api/receipts/save
// @desc    Save receipt as PDF to local folder
// @access  Private
router.post('/save', async (req, res) => {
  try {
    const { orderData, htmlContent } = req.body;
    
    if (!orderData || !htmlContent) {
      return res.status(400).json({ message: 'Order data and HTML content are required' });
    }

    // Create receipts directory if it doesn't exist
    const receiptsDir = path.join(__dirname, '../../receipts');
    await fs.mkdir(receiptsDir, { recursive: true });

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `receipt-${orderData.orderNumber || orderData._id}-${timestamp}.html`;
    const filepath = path.join(receiptsDir, filename);

    // Create HTML content with proper styling for printing
    const fullHtmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt - ${orderData.orderNumber || orderData._id}</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            line-height: 1.6;
            color: #333;
        }
        .receipt-header { 
            border-bottom: 2px solid #000; 
            padding-bottom: 20px; 
            margin-bottom: 20px; 
        }
        .receipt-title { 
            font-size: 24px; 
            font-weight: bold; 
            margin-bottom: 10px;
        }
        .receipt-details { 
            display: flex; 
            justify-content: space-between; 
            flex-wrap: wrap;
        }
        .receipt-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
        }
        .receipt-table th, .receipt-table td { 
            border: 1px solid #ddd; 
            padding: 12px 8px; 
            text-align: left; 
        }
        .receipt-table th { 
            background-color: #f2f2f2; 
            font-weight: bold;
        }
        .receipt-total { 
            text-align: right; 
            margin-top: 20px; 
        }
        .receipt-total .total { 
            font-size: 18px; 
            font-weight: bold; 
        }
        .customer-info, .business-info {
            margin-bottom: 20px;
        }
        .customer-info h3, .business-info h3 {
            margin-bottom: 10px;
            color: #333;
        }
        .payment-info {
            background-color: #f9f9f9;
            padding: 15px;
            border-radius: 5px;
            margin-top: 20px;
        }
        @media print {
            body { margin: 0; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    ${htmlContent}
    <div class="no-print" style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; font-size: 12px;">
        <p>Receipt saved on: ${new Date().toLocaleString()}</p>
        <p>File: ${filename}</p>
    </div>
</body>
</html>`;

    // Save the file
    await fs.writeFile(filepath, fullHtmlContent, 'utf8');

    res.json({
      message: 'Receipt saved successfully',
      filename: filename,
      filepath: filepath,
      savedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Save receipt error:', error);
    res.status(500).json({ message: 'Failed to save receipt' });
  }
});

// @route   GET /api/receipts/list
// @desc    Get list of saved receipts
// @access  Private
router.get('/list', async (req, res) => {
  try {
    const receiptsDir = path.join(__dirname, '../../receipts');
    
    try {
      const files = await fs.readdir(receiptsDir);
      const receiptFiles = files
        .filter(file => file.endsWith('.html'))
        .map(file => {
          const stats = fs.statSync(path.join(receiptsDir, file));
          return {
            filename: file,
            createdAt: stats.birthtime,
            size: stats.size
          };
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      res.json({ receipts: receiptFiles });
    } catch (error) {
      // Directory doesn't exist yet
      res.json({ receipts: [] });
    }
  } catch (error) {
    console.error('List receipts error:', error);
    res.status(500).json({ message: 'Failed to list receipts' });
  }
});

// @route   GET /api/receipts/view/:filename
// @desc    View a receipt file
// @access  Private
router.get('/view/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(__dirname, '../../receipts', filename);
    
    // Check if file exists
    try {
      await fs.access(filepath);
    } catch (error) {
      return res.status(404).json({ message: 'Receipt file not found' });
    }

    // Read and serve the file
    const fileContent = await fs.readFile(filepath, 'utf8');
    res.setHeader('Content-Type', 'text/html');
    res.send(fileContent);
  } catch (error) {
    console.error('View receipt error:', error);
    res.status(500).json({ message: 'Failed to view receipt' });
  }
});

// @route   GET /api/receipts/download/:filename
// @desc    Download a receipt file
// @access  Private
router.get('/download/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(__dirname, '../../receipts', filename);
    
    // Check if file exists
    try {
      await fs.access(filepath);
    } catch (error) {
      return res.status(404).json({ message: 'Receipt file not found' });
    }

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/html');
    
    // Stream the file
    const fileStream = require('fs').createReadStream(filepath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download receipt error:', error);
    res.status(500).json({ message: 'Failed to download receipt' });
  }
});

module.exports = router;
