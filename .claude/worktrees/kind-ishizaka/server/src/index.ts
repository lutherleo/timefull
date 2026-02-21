import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import MongoStore from 'connect-mongo';

import { connectDB } from './db';
import { User } from './models';
import authRouter from './routes/auth';
import meetingsRouter from './routes/meetings';
import availabilityRouter from './routes/availability';
import rsvpRouter from './routes/rsvp';
import attendanceRouter from './routes/attendance';
import calendarRouter from './routes/calendar';
import { errorHandler } from './middleware/error';

const app = express();
const PORT = process.env.PORT ?? 3000;
const MONGO_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/timefull';

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// ── Session ───────────────────────────────────────────────────────────────────
app.use(session({
  store: MongoStore.create({ mongoUrl: MONGO_URI }),
  secret: process.env.SESSION_SECRET ?? 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
  },
}));

// ── Passport / Google OAuth ───────────────────────────────────────────────────
passport.use(new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    callbackURL: process.env.GOOGLE_CALLBACK_URL!,
  },
  async (_accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) return done(new Error('No email from Google'));

      const user = await User.findOneAndUpdate(
        { googleId: profile.id },
        {
          $set: {
            name: profile.displayName,
            email,
            avatarUrl: profile.photos?.[0]?.value,
            accessToken: _accessToken,
            ...(refreshToken && { refreshToken }),
          },
          $setOnInsert: { googleId: profile.id },
        },
        { upsert: true, new: true }
      );

      // Link any pending invitations to this newly-signed-in user
      const { Invitation } = await import('./models');
      await Invitation.updateMany({ email, userId: { $exists: false } }, { userId: user._id });

      done(null, user);
    } catch (err) {
      done(err as Error);
    }
  }
));

passport.serializeUser((user: Express.User, done) => {
  done(null, (user as { _id: { toString(): string } })._id.toString());
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id).lean();
    if (!user) return done(null, false);
    // Expose both .id and ._id for convenience
    done(null, { ...user, id: user._id.toString() });
  } catch (err) {
    done(err);
  }
});

app.use(passport.initialize());
app.use(passport.session());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/auth', authRouter);
app.use('/api/meetings', meetingsRouter);
app.use('/api/meetings/:id/availability', availabilityRouter);
app.use('/api/meetings/:id/attendance', attendanceRouter);
app.use('/api/calendar', calendarRouter);
app.use('/rsvp', rsvpRouter);

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Timefull server running on http://localhost:${PORT}`);
  });
}).catch((err) => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});

export default app;
