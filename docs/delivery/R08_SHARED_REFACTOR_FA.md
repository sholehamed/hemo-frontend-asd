# R08-05A — حذف تکرار بارگذاری مجوز صفحات
مبنا: main پس از ادغام PR57 (3bfdd47).
شش سرویس صفحه‌ای Admission، BloodRequest، BloodBank، Transfusion، Hemovigilance، Quality دارای تکرار یکسان در signal، شماره نسل درخواست و fail-closed بودند. HemoScopedCapabilities<T> در core/hemo این رفتار را به یک کلاس غیر singleton و نمونه محلی هر صفحه منتقل می‌کند. API عمومی سرویس‌ها، نوع capability، loading، متد load، بررسی strict true، ساختار permissions در Quality و endpointهای موجود حفظ شده‌اند. هیچ تغییر در نقش‌ها، درخواست‌های backend، guard، session store یا سیاست بالینی ایجاد نشده است.
DashboardPageAccess جداگانه باقی ماند چون شش پاسخ موازی، وضعیت خطای مستقل و رفتار تجمیع دارد؛ تعمیم اجباری آن می‌تواند semantics را تغییر دهد.
تست‌های جدید: بارگذاری مجدد و خطا، null، ترتیب معکوس پاسخ‌ها، رد پاسخ قدیمی، تغییر نقش، جلوگیری از درخواست جدید پس از invalidate و استقلال صفحات. تست‌های موجود HTTP و مرورگر همچنان اجرا می‌شوند. CI جدید هنوز تأیید نشده است.
