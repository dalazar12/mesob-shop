"use client";

export default function PrintButton() {
  return <button onClick={() => window.print()} className="btn-alt">Print receipt</button>;
}
