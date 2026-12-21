/** 홈 — 페이지는 widgets 를 배치만 한다. 새 화면은 (main) 아래에 폴더를 만든다. */
export default function HomePage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">홈</h1>
      <p className="text-muted-foreground">
        로그인한 사용자만 보는 화면입니다. 헤더의 이름은 <code>entities/user</code>, 로그아웃은{" "}
        <code>features/auth/logout</code>, 틀은 <code>widgets/app-shell</code> 에서 옵니다.
      </p>
    </section>
  );
}
