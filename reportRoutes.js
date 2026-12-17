
const express = require("express");
const WasteReport = require("../models/WasteReport");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// CREATE REPORT
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { area, landmark, description, wasteType } = req.body;

    const report = await WasteReport.create({
      area,
      landmark,
      description,
      wasteType,
      reportedBy: req.user.id
    });

    res.status(201).json({
      message: "Waste report submitted successfully",
      report
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET MY REPORTS
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const reports = await WasteReport.find({
      reportedBy: req.user.id
    });

    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET ALL REPORTS - ADMIN ONLY
router.get("/", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const reports = await WasteReport.find()
      .populate("reportedBy", "name email");

    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// EDIT OWN REPORT
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    if (report.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You cannot edit this report"
      });
    }

    if (report.status !== "Reported") {
      return res.status(403).json({
        message: "Only reported complaints can be edited"
      });
    }

    const { area, landmark, description, wasteType } = req.body;

    if (area !== undefined) report.area = area;
    if (landmark !== undefined) report.landmark = landmark;
    if (description !== undefined) report.description = description;
    if (wasteType !== undefined) report.wasteType = wasteType;

    await report.save();

    res.json({
      message: "Report updated successfully",
      report
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE STATUS - ADMIN ONLY
router.put("/:id/status", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const report = await WasteReport.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!report) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    res.json({
      message: "Report status updated successfully",
      report
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE REPORT - OWNER OR ADMIN
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    const isOwner =
      report.reportedBy.toString() === req.user.id;

    const isAdmin = req.user.role === "Admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You cannot delete this report"
      });
    }

    if (!isAdmin && report.status !== "Reported") {
      return res.status(403).json({
        message: "Only reported complaints can be deleted"
      });
    }

    await report.deleteOne();

    res.json({
      message: "Waste report deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

