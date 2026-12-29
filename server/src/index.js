import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import eventsRouter from './routes/events.js';
import registrationsRouter from './routes/registrations.js';
import teamsRouter from './routes/teams.js';
import { notFound, errorHandler } from './middleware/errors.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: allowedOrigin, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'EventX API' }));
app.use('/api/events', eventsRouter);
app.use('/api/registrations', registrationsRouter);
app.use('/api/teams', teamsRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`EventX API running at http://localhost:${port}`);
});
