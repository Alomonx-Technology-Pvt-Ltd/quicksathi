import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Clock, ArrowLeft } from "lucide-react";

/**
 * Displayed on category/detail routes while the category has Coming Soon enabled.
 */
export default function CategoryComingSoonView({ name, compact = false }) {
  const { t } = useTranslation();

  return (
    <div
      className={
        compact
          ? "w-full rounded-2xl border border-rose-200 bg-rose-50/40 px-6 py-12 text-center"
          : "min-h-[65vh] flex items-center justify-center px-4 py-16 bg-slate-50/60"
      }
    >
      <div className="max-w-md w-full mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-sm p-8 text-center">
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500">
          <Clock className="w-7 h-7" />
        </div>

        <span className="inline-block mb-3 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white bg-gradient-to-r from-[#ff2e63] to-[#f43f5e] shadow-sm">
          {t("serviceDetail.comingSoon", "Coming Soon")}
        </span>

        {name && (
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            {name}
          </h1>
        )}

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          {t(
            "serviceDetail.comingSoonText",
            "This category is currently marked Coming Soon. Bookings will open once launched by the admin."
          )}
        </p>

        {!compact && (
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("serviceDetail.backHome", "Back to Home")}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
