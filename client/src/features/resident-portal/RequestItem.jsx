import { StatusBadge } from "../../components/ui/Badge";
import { formatDate } from "../../lib/formatters";

export function RequestItem({ request, detailed = false }) {
  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 break-words text-sm font-semibold text-slate-900">{request.title}</p>
        <StatusBadge status={request.status} />
      </div>
      <p className="mt-1 text-xs text-slate-500">Submitted {formatDate(request.created_at)}</p>
      {detailed && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{request.details}</p>}
      {detailed && request.preferred_schedule && (
        <p className="mt-2 text-xs text-slate-600">Preferred schedule: {request.preferred_schedule}</p>
      )}
      {request.admin_response && (
        <div className="mt-3 border-l-2 border-primary-600 pl-3">
          <p className="text-xs font-semibold text-primary-700">
            HOA response{request.admin_response_at ? ` · ${formatDate(request.admin_response_at)}` : ""}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{request.admin_response}</p>
        </div>
      )}
    </li>
  );
}
