// Fills the database with sample students so the UI is not empty in a demo.
// Run:  npm run seed
// WARNING: this deletes every existing student first.

import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db.js";
import Student from "../models/Student.js";

const first = ["Asha", "Ravi", "Meera", "Kiran", "Divya", "Arjun", "Sneha", "Rahul",
  "Pooja", "Vikram", "Ananya", "Suresh", "Lakshmi", "Nikhil", "Priya",
  "Manoj", "Deepa", "Rohit", "Kavya", "Harish"];
const last = ["Rao", "Kumar", "Shetty", "Reddy", "Nayak", "Gowda", "Pai", "Hegde",
  "Murthy", "Bhat"];
const courses = ["BCA", "BSc", "BE"];

const students = first.map((name, i) => ({
  name: `${name} ${last[i % last.length]}`,
  usn: `1KS23CA${String(i + 1).padStart(3, "0")}`,
  email: `${name.toLowerCase()}.${i + 1}@college.edu`,
  course: courses[i % courses.length],
  semester: 5 + (i % 2),
  // a believable spread: a few failures, a few toppers, most in the middle
  marks: [34, 86, 72, 91, 58, 45, 67, 78, 39, 95,
          62, 71, 55, 83, 48, 29, 74, 88, 66, 52][i],
}));

await connectDB();
await Student.deleteMany({});
const created = await Student.insertMany(students);
console.log(`Inserted ${created.length} students.`);

const avg = created.reduce((s, x) => s + x.marks, 0) / created.length;
console.log(`Average marks: ${avg.toFixed(1)} | Passed: ${created.filter((s) => s.marks >= 40).length}`);

await mongoose.disconnect();
