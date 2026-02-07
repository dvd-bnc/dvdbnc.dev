import AnimatedBackground from "./animated_bg";

export default function Home() {
  return (
    <div
      id="body"
      className="flex min-h-screen items-center justify-center font-sans bg-white dark:bg-black"
    >
      <AnimatedBackground
        className="absolute top-0 bottom-0 left-0 right-0 w-full h-full z-0 opacity-40 dark:opacity-30"
        gridCellSize={30}
        drawGrid
      />
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-center py-32 px-16 sm:items-center z-1">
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
