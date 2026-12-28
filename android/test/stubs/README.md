Robolectric expects `androidx.test:monitor`, which is only on Google's Maven.
These are empty stand-ins for the parts it calls, so the tests need Maven Central
alone. They are never part of the app.
