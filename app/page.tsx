export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-center py-32 px-16 bg-white dark:bg-black sm:items-center">
        <h1 className="text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50 text-center">
          As it stands, this is all there is.
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400 text-center">
          For now, check out{" "}
          <a
            href="https://github.com/dvd-bnc"
            className="font-medium text-zinc-950 dark:text-zinc-50"
          >
            my github
          </a>{" "}
          or{" "}
          <a
            href="https://instagram.com/dvd.bnc"
            className="font-medium text-zinc-950 dark:text-zinc-50"
          >
            my instagram
          </a>
          .
        </p>
      </main>
    </div>
  );
}
