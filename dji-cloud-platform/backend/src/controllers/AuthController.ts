import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { config } from '../config';
import { logger } from '../utils/logger';

const userRepository = AppDataSource.getRepository(User);

export class AuthController {
  async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
      }

      const user = await userRepository.findOne({
        where: [{ username }, { email: username }],
      });

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValid = await user.comparePassword(password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!user.isActive) {
        return res.status(401).json({ error: 'Account is inactive' });
      }

      const payload = { userId: Number(user.id), username: user.username, role: user.role };
      const accessToken = jwt.sign(payload, config.jwt.secret as any);

      logger.info(`User logged in: ${user.username}`);

      res.json({
        accessToken,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async register(req: Request, res: Response) {
    try {
      const { username, email, password, fullName } = req.body;

      const existingUser = await userRepository.findOne({
        where: [{ username }, { email }],
      });

      if (existingUser) {
        return res.status(400).json({
          error: 'Username or email already exists',
        });
      }

      const user = new User();
      user.username = username;
      user.email = email;
      user.fullName = fullName || username;
      user.role = 'user';
      await user.hashPassword(password);

      await userRepository.save(user);

      logger.info(`New user registered: ${username}`);

      res.status(201).json({
        message: 'User created successfully',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      });
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async me(req: any, res: Response) {
    try {
      const user = req.user;
      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async createAdminIfNotExists() {
    try {
      const adminExists = await userRepository.findOne({
        where: { role: 'admin' },
      });

      if (!adminExists) {
        const admin = new User();
        admin.username = 'admin';
        admin.email = 'admin@localhost';
        admin.fullName = 'System Administrator';
        admin.role = 'admin';
        await admin.hashPassword('admin123');
        await userRepository.save(admin);
        logger.info('Default admin user created');
        logger.info('Username: admin, Password: admin123');
      }
    } catch (error) {
      logger.error('Error creating admin user:', error);
    }
  }
}

export const authController = new AuthController();
