import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'Server is alive and ready for AI!' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});