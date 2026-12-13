export default function errorHandler(err, req, res, next) {
    if (err.name === "ValidationError") return res.status(400).json({ error: err.message });
    if (err.name === "CastError") return res.status(400).json({ error: "Invalid id format" });
    if (err.code === 11000) return res.status(409).json({ error: "Duplicate value", fields: err.keyValue});
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
}
