const express = require('express');
const router = express.Router();

/*
 * International student services routes
 *
 * Provides curated links or partner offerings for international students.
 * In a production system these could be stored in the database and
 * administered via an admin panel. For this MVP we include them as static
 * arrays. Each service returns a list of objects with a name and a URL. If
 * affiliate revenue is implemented, the URL may contain tracking parameters.
 */

const services = {
  visa: [
    { name: 'VisaPro', url: 'https://www.visapro.com/' },
    { name: 'Immigration Pros', url: 'https://www.immigrationpros.com/' },
  ],
  transfer: [
    { name: 'University Transfer Guide', url: 'https://www.collegetransfer.net/' },
    { name: 'Transferology', url: 'https://www.transferology.com/' },
  ],
  loan: [
    { name: 'Prodigy Finance', url: 'https://prodigyfinance.com/' },
    { name: 'Mpower Financing', url: 'https://www.mpowerfinancing.com/' },
  ],
  sim: [
    { name: 'Mint Mobile', url: 'https://www.mintmobile.com/' },
    { name: 'Tello', url: 'https://tello.com/' },
  ],
  tax: [
    { name: 'Sprintax', url: 'https://www.sprintax.com/' },
    { name: 'TurboTax', url: 'https://turbotax.intuit.com/' },
  ],
};

router.get('/:type', (req, res) => {
  const { type } = req.params;
  const list = services[type];
  if (!list) {
    return res.status(404).json({ error: 'Service not found' });
  }
  res.json(list);
});

module.exports = router;