import 'express';
import { ClerkClaims } from './clerk';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: ClerkClaims;
  }
}
