import * as checkinService from '../services/checkin.service.js';

export const checkIn = async (req, res, next) => {
  try {
    const codeOrToken = req.body.ticketCode || req.body.qrToken;
    if (!codeOrToken) {
      return res.status(400).json({ message: 'Provide ticketCode or qrToken' });
    }
    const result = await checkinService.verifyAndCheckIn({
      codeOrToken,
      organizerId: req.user.id,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
};