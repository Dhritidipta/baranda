package in.dhritidipta.baranda;

import android.content.res.Resources;

final class Words {
    private Words() {}

    static String due(Resources res, int daysLeft) {
        if (daysLeft == 0) return res.getString(R.string.due_today);
        if (daysLeft == 1) return res.getString(R.string.due_tomorrow);
        if (daysLeft > 0) return res.getQuantityString(R.plurals.due_in, daysLeft, daysLeft);
        return res.getQuantityString(R.plurals.days_late, -daysLeft, -daysLeft);
    }
}
