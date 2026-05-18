import PageShell from "../components/Layout/PageShell";

export default function FinishedPage() {
  return (
    <PageShell>
      <section className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="text-3xl font-semibold tracking-normal text-gray-950">
          面试已结束
        </h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          感谢你完成本次模拟面试。现在可以关闭此页面。
        </p>
      </section>
    </PageShell>
  );
}
