import InstallmentsTable from "@/components/table/InstallmentsTable";

export default function InstallmentsPage() {
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      <div className="dashboard-content p-4 sm:p-6 text-start rounded-2xl">
        <InstallmentsTable />
      </div>
    </div>
  );
}
