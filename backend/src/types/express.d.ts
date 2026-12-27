declare global {
  namespace Express {
    interface Request {
      id: string;
      rawBody?: Buffer;
      user?: {
        id: string;
        role: 'super_admin' | 'manager' | 'content_editor' | 'sales_rep';
        email: string;
      };
    }
  }
}

export {};
