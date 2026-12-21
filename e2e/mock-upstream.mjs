// e2e 용 가짜 백엔드 — README 의 '백엔드 계약'대로 응답한다. 실제 백엔드 없이 로그인 · 갱신 · 만료 흐름을 끝까지 돌린다.
// 테스트는 /__test/* 로 상태를 바꾼다 (토큰 만료 · 갱신 거절 · 갱신 서버 오류).
import http from "node:http";

const PORT = Number(process.env.MOCK_UPSTREAM_PORT ?? 8787);
const USER = { id: 1, name: "홍길동", email: "user@example.com" };
const PASSWORD = "password";

let state;
function reset() {
  // refreshMode: ok(새 토큰) | reject(401 — 세션 끝) | error(500 — 서버 오류)
  state = { seq: 1, access: "access-1", refresh: "refresh-1", refreshMode: "ok" };
}
reset();

const tokens = () => ({
  accessToken: state.access,
  refreshToken: state.refresh,
  expiresIn: 1800,
  refreshExpiresIn: 7200,
});

function send(res, status, data = null, message = status < 400 ? "OK" : "Error") {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify({ code: status, message, data }));
}

http
  .createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const { pathname } = new URL(req.url, "http://mock");

    switch (pathname) {
      case "/__test/health":
        return send(res, 200);
      case "/__test/reset":
        reset();
        return send(res, 200);
      case "/__test/expire-access":
        state.access = `expired-${state.seq}`;
        return send(res, 200);
      case "/__test/refresh-mode":
        state.refreshMode = body.mode;
        return send(res, 200);

      case "/api/v1/auth/login":
        if (body.email !== USER.email || body.password !== PASSWORD) {
          return send(res, 401, null, "이메일 또는 비밀번호가 다릅니다.");
        }
        reset();
        return send(res, 200, tokens());
      case "/api/v1/auth/refresh":
        if (state.refreshMode === "error") return send(res, 500);
        if (state.refreshMode === "reject" || body.refreshToken !== state.refresh) {
          return send(res, 401, null, "invalid_grant");
        }
        state.seq += 1;
        state.access = `access-${state.seq}`;
        state.refresh = `refresh-${state.seq}`;
        return send(res, 200, tokens());
      case "/api/v1/auth/logout":
        return send(res, 200);
    }

    // 그 밖의 API 는 access token 이 맞아야 한다
    if (req.headers.authorization !== `Bearer ${state.access}`) return send(res, 401);
    if (pathname === "/api/v1/users/me") return send(res, 200, USER);
    return send(res, 404);
  })
  .listen(PORT, () => console.log(`mock upstream :${PORT}`));
