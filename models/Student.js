import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
    name: { type: String, required: [true, "Name is required"], trim: true },
    usn: { type: String, required: true, unique: true, uppercase: true, trim: true },
    email: { type: String, required: true, lowercase: true, match: [/^\S+@\S+\.\S+$/,
    "Invalid email"] },
    course: {type: String, enum: ["BCA", "BSc", "BE"], default: "BCA"},
    semester: { type: Number, required: true, min: 1, max: 8 },
    marks: { type: Number, min: 0, max: 100, default: 0 }
},
{ timestamps: true } // adds createdAt and updatedAt automatically
);

export default mongoose.model("Student", studentSchema); // collection name: "students"