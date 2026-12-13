# Student API — Express + MongoDB + Gemini

Backend for the **Student Record App** built during the 12-day *Full Stack Development using MERN with AI* workshop.

Frontend repo: **student-ui**

---

## What it does

| | |
|---|---|
| **Stack** | Node.js · Express 5 · MongoDB Atlas · Mongoose · Google Gen AI SDK |
| **Features** | Full CRUD, search, pagination, class statistics, 3 AI endpoints |
| **Pattern** | Pattern A from the playbook — the LLM is called from the server, never the browser |

---

## 1. Setup

```bash
git clone https://github.com/<your-username>/student-api.git
cd student-api
npm install
cp .env.example .env     # then fill in the values (see below)
```

### Filling in `.env`

| Variable | Where to get it |
|---|---|
| `PORT` | Leave as `4000` |
| `MONGODB_URI` | MongoDB Atlas -> Connect -> Drivers. Put the database name (`studentdb`) before the `?` |
| `CLIENT_URL` | `http://localhost:5173` locally; add your Vercel URL after deploying, comma-separated |
| `GEMINI_API_KEY` | Free key from Google AI Studio: https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Run `npm run ai:models` and paste one of the ids it prints |

> **`.env` is in `.gitignore` and must never be committed.** It holds your database password and your API key. If you ever push one by accident, rotate both immediately — bots scrape public GitHub within minutes.

### Atlas password gotcha
Use a password of **letters and digits only**. Characters like `@`, `#`, `/` and `:` break the connection string unless URL-encoded.

---

## 2. Run

```bash
npm run ai:models   # check your Gemini key works and list usable model ids
npm run seed        # fill the database with 20 sample students (deletes existing)
npm run dev         # start with auto-restart on save
```

You should see:

```
MongoDB connected
API running on http://localhost:4000
CORS allows: http://localhost:5173
AI: enabled (gemini-...)
```

Open http://localhost:4000 in a browser — it returns a JSON health check listing the endpoints.

---

## 3. API reference

Base URL: `http://localhost:4000/api`

### Students

| Method | Endpoint | Body / Query | Success | Errors |
|---|---|---|---|---|
| `GET` | `/students` | `?search=ra&page=1&limit=10` | `200` array | — |
| `GET` | `/students/stats` | — | `200` object | — |
| `GET` | `/students/:id` | — | `200` object | `400` bad id · `404` |
| `POST` | `/students` | student JSON | `201` created | `400` validation · `409` duplicate USN |
| `PUT` | `/students/:id` | partial JSON | `200` updated | `400` · `404` |
| `DELETE` | `/students/:id` | — | `204` no body | `404` |

`/students/stats` is declared **before** `/students/:id` in `routes/students.js`. Express matches top to bottom, so the other order would read `stats` as an id.

Student object:

```json
{
  "name": "Asha Rao",
  "usn": "1KS23CA001",
  "email": "asha@college.edu",
  "course": "BCA",
  "semester": 5,
  "marks": 86
}
```

Validation: `name`, `usn`, `email`, `semester` required · `usn` unique and uppercased · `course` one of `BCA`/`BSc`/`BE` · `semester` 1-8 · `marks` 0-100.

### AI

| Method | Endpoint | Body | Returns |
|---|---|---|---|
| `GET` | `/ai/status` | — | `{ configured, model }` |
| `POST` | `/ai/feedback/:id` | — | `{ feedback }` — 3 study tips for that student |
| `POST` | `/ai/chat` | `{ messages: [{ role, text }] }` | `{ reply }` — answers using class statistics |
| `POST` | `/ai/quiz` | `{ topic, count }` | `{ questions: [...] }` — validated MCQs |

If `GEMINI_API_KEY` is absent every AI route returns `503` with a readable message instead of crashing, so the rest of the app keeps working.

**Privacy:** `/ai/feedback/:id` sends only the course, semester and marks to Google — never the name, USN or email. Send a model the minimum it needs to do the job.

---

## 4. Project structure

```
student-api/
├── server.js                  app setup, CORS, routes, startup
├── db.js                      MongoDB connection
├── models/Student.js          Mongoose schema and validation
├── routes/students.js         CRUD + stats
├── routes/ai.js               Gemini endpoints
├── lib/gemini.js              shared AI client and error messages
├── middleware/errorHandler.js maps errors to status codes
├── scripts/seed.js            sample data
├── scripts/list-models.js     discover current Gemini model ids
├── postman_collection.json    import into Postman to test everything
├── .env.example               template (safe to commit)
└── .env                       your real secrets (never committed)
```

---

## 5. Testing with Postman

Import `postman_collection.json`, set the collection variable `baseUrl` to `http://localhost:4000/api`, then run the requests top to bottom. The POST request saves the new `_id` into `studentId` automatically, so the GET/PUT/DELETE requests below it work without copy-pasting.

Try to break it — that is where the learning is:

- POST the same USN twice -> `409`
- `marks: 150` -> `400`
- `GET /students/abc` -> `400` invalid id format
- `DELETE` an id twice -> `404`

---

## 6. Deploy

See **MERN-Deployment-Guide.pdf**. Short version:

1. Push to GitHub (check `.env` is **not** in the repo).
2. Render -> New -> Web Service -> connect this repo.
   Build `npm install` · Start `npm start`.
3. Add environment variables in Render: `MONGODB_URI`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CLIENT_URL`.
4. MongoDB Atlas -> Network Access -> allow `0.0.0.0/0` so Render can connect.
5. After the frontend is live, set `CLIENT_URL` to the Vercel URL and redeploy.

---

## 7. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `querySrv ECONNREFUSED` | Network blocks MongoDB's port, common on campus Wi-Fi | Phone hotspot, or install MongoDB locally and use `mongodb://127.0.0.1:27017/studentdb` |
| `MongooseServerSelectionError` | Your IP is not allowed | Atlas -> Network Access -> Add IP |
| `bad auth` | Wrong password, or a special character in it | Reset to letters and digits only |
| CORS error in browser, Postman fine | The frontend origin is not in `CLIENT_URL` | Add it, restart the server |
| `Cannot set headers after they are sent` | A missing `return` before `res.json()` | `return res.status(404).json(...)` |
| AI returns `503` | No key | Add `GEMINI_API_KEY`, restart |
| AI says model not available | Model id changed | `npm run ai:models`, update `GEMINI_MODEL` |

---

Built for the SwipeGen MERN workshop.
