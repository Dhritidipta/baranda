package in.dhritidipta.baranda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Sets the alarm again after a restart, an update or a clock change. */
public final class RescheduleReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Reminder.schedule(context);
        ThirstyWidget.refreshAll(context);
    }
}
