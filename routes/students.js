import { Router } from "express";
import Student from "../models/Student.js";

const router = Router();

// GET /api/students?search=ra&page=1&limit=10
router.get("/", async (req, res) => {
    const { search = "", page = 1, limit = 10 } = req.query;
    const filter = search ? { name: { $regex: search, $options: "i" } } : {};
    const students = await Student.find(filter)
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit));
    res.json(students);
});

// GET /api/students/stats
// IMPORTANT: this must be declared BEFORE "/:id".
// Express matches routes top to bottom, so if "/:id" came first it would treat
// the word "stats" as an id and try to look up a student with that id.
router.get("/stats", async (req, res) => {
    const [result] = await Student.aggregate([
        {
            $group: {
                _id: null,
                count: { $sum: 1 },
                average: { $avg: "$marks" },
                highest: { $max: "$marks" },
                lowest: { $min: "$marks" },
                passed: { $sum: { $cond: [{ $gte: ["$marks", 40] }, 1, 0] } },
            },
        },
    ]);

    if (!result) return res.json({ count: 0, average: 0, highest: 0, lowest: 0, passed: 0, passRate: 0 });

    res.json({
        count: result.count,
        average: Number(result.average.toFixed(1)),
        highest: result.highest,
        lowest: result.lowest,
        passed: result.passed,
        passRate: Number(((result.passed / result.count) * 100).toFixed(1)),
    });
});

router.get("/:id", async (req, res) => {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json(student);
});

router.post("/", async (req, res) => {
    const student = await Student.create(req.body);
    res.status(201).json(student);
});

router.put("/:id", async (req, res) => {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
        new: true, runValidators: true,
    });
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json(student);
});

router.delete("/:id", async (req, res) => {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.status(204).end();
});

export default router;
