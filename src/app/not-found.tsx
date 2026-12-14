import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-extrabold text-brand">404</p>
      <p className="my-4">This page does not exist.</p>
      <Link href="/" className="btn">Back to the shop</Link>
    </div>
  );
}
