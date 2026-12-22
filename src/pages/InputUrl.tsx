import { Show, createSignal, onMount } from "solid-js";
import { writeClipboard } from "@solid-primitives/clipboard";
import toast, { Toaster } from "solid-toast";
import Wrapper from "../components/Wrapper";

const EXPIRY_OPTIONS = [
  { value: "unlimited", label: "No expiry" },
  { value: "1d", label: "1 day" },
  { value: "1w", label: "1 week" },
  { value: "1m", label: "1 month" },
  { value: "1y", label: "1 year" },
  { value: "1x", label: "One time" },
] as const;

const InputUrl = () => {
  let input: HTMLInputElement | undefined;

  const [url, setUrl] = createSignal("https://");
  const [short, setShort] = createSignal("");
  const [expiry, setExpiry] = createSignal<string>("unlimited");
  const [pending, setPending] = createSignal(false);

  const shorten = async (): Promise<string | null> => {
    const expiryValue = expiry();
    const body: Record<string, string> = { url: url() };
    if (expiryValue !== "unlimited") body.expiry = expiryValue;

    try {
      const response = await fetch(import.meta.env.VITE_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        const result = (await response.json()) as { short: string };
        return "https://" + import.meta.env.VITE_BASE + "/" + result.short;
      }
      if (response.status === 400) {
        toast.error("Invalid URL");
      } else if (response.status === 429) {
        toast.error("Too many requests, please try again later");
      } else {
        toast.error("Something went wrong");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not reach the server");
    }
    return null;
  };

  const copy = (value: string) => {
    writeClipboard(value);
    toast.success("Copied to clipboard!");
  };

  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (pending()) return;
    setPending(true);
    try {
      const result = await shorten();
      if (result) {
        setShort(result);
        copy(result);
      }
    } finally {
      setPending(false);
    }
  };

  onMount(() => input?.focus());

  return (
    <Wrapper>
      <h1 class="font-display text-4xl font-bold tracking-tight text-text-1 mb-2 m-0">
        {import.meta.env.VITE_BASE}
      </h1>
      <p class="text-text-3 text-sm mb-8 mt-1 tracking-wide">makes links short.</p>
      <form
        class="flex w-full max-w-sm flex-col gap-3 px-6 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:px-0"
        onSubmit={onSubmit}
      >
        {/* 16px text on phones: iOS Safari zooms in when a field with smaller text gets focus. */}
        <input
          ref={input}
          id="input"
          type="text"
          inputmode="url"
          aria-label="URL to shorten"
          class="h-10 w-full sm:w-80 bg-surface-2 border border-white/8 rounded-md px-4 text-text-1 text-base sm:text-sm placeholder:text-text-3 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-transparent transition-all"
          value={url()}
          onInput={(e) => setUrl(e.currentTarget.value)}
        />
        <div class="relative">
          <select
            aria-label="Expiry"
            class="appearance-none h-10 w-full sm:w-auto bg-surface-2 border border-white/8 rounded-md pl-4 sm:pl-3 pr-8 text-text-2 text-base sm:text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-transparent transition-all"
            onChange={(e) => setExpiry(e.currentTarget.value)}
          >
            {EXPIRY_OPTIONS.map((opt) => (
              <option value={opt.value} class="bg-surface-2">
                {opt.label}
              </option>
            ))}
          </select>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-text-3">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </div>
        </div>
        <button
          type="submit"
          disabled={pending()}
          class="h-10 px-5 bg-accent hover:bg-accent-dim text-white text-sm font-semibold rounded-md cursor-pointer border-none transition-all duration-200 active:scale-[0.97] hover:shadow-[0_0_24px_rgba(123,108,246,0.18)] focus:outline-none focus:ring-2 focus:ring-accent/35 disabled:opacity-60 disabled:cursor-wait"
        >
          Shorten
        </button>
      </form>
      <Show when={short()}>
        <button
          type="button"
          class="mt-6 font-mono text-teal text-sm hover:text-teal/80 transition-colors cursor-pointer bg-transparent border-none p-0"
          onClick={() => copy(short())}
        >
          {short()}
        </button>
      </Show>
      <Toaster />
    </Wrapper>
  );
};

export default InputUrl;
