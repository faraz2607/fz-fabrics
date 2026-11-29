import Loader from "./components/Loader";

export default function Loading() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <Loader size="lg" label="Loading page" />
    </div>
  );
}
