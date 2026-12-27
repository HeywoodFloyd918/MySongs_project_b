import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { asyncHandler } from "../../shared/utils/async-handler";
import { UnauthorizedError } from "../../shared/errors/AppError";
import { env } from "../../config/env";
import { durationToMs } from "../../shared/utils/duration";

const REFRESH_COOKIE = "refreshToken";
const REFRESH_COOKIE_PATH = "/api/auth";
const REFRESH_MAX_AGE = durationToMs(env.JWT_REFRESH_EXPIRES_IN);

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const { accessToken, refreshToken, user } = await this.service.register(
      email,
      password,
      req.headers["user-agent"],
      req.ip ?? undefined
    );
    this.setRefreshCookie(res, refreshToken);
    res.status(201).json({ accessToken, user });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const { accessToken, refreshToken, user } = await this.service.login(
      email,
      password,
      req.headers["user-agent"],
      req.ip ?? undefined
    );
    this.setRefreshCookie(res, refreshToken);
    res.json({ accessToken, user });
  });

  refresh = asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!token) throw new UnauthorizedError("Missing refresh token");

    const { accessToken, refreshToken } = await this.service.refresh(
      token,
      req.headers["user-agent"],
      req.ip ?? undefined
    );
    this.setRefreshCookie(res, refreshToken);
    res.json({ accessToken });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (token) await this.service.logout(token);
    res.clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH });
    res.status(204).send();
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.service.getMe(req.user!.id);
    res.json({ user });
  });

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: REFRESH_MAX_AGE,
      path: REFRESH_COOKIE_PATH,
    });
  }
}