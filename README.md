# Fresh Shop

A simple product catalog with ordering and no payment step. Built with Angular, Angular Material and Firebase (Firestore, Auth, Hosting).

- `/` shop: anyone with the link picks a quantity and adds products to a cart
- `/cart` cart: the customer enters name, phone and address and sends the order
- `/admin` admin: you sign in, add or edit products (with image upload or paste), see orders and change their status

## Who is admin

An account is admin when Firestore has a document named after its **User UID** in the `admins` collection.
The security rules stop anyone from creating that document from the app, so only someone with access to the Firebase console can add an admin.

To make an account admin:

1. Firebase console → **Authentication → Users**: add the user (email + strong password) and copy its **User UID**.
2. Firebase console → **Firestore Database → Data**: **Start collection** (or open `admins`), Collection ID `admins`.
3. **Document ID**: paste the User UID. Add any field, e.g. `note` (string) = `owner`. Save.

To remove an admin, delete their document from `admins`.

## Run locally (uses emulators, never live data)

Java must be installed for the emulators.

```powershell
npm run emulators
```

```powershell
npm start
```

Open http://localhost:4200. The emulator UI at http://localhost:4000 shows the data.
For a local admin, add a user in the emulator UI's Authentication tab, then add an `admins/<that user's UID>` document in its Firestore tab.

## Go live (first time)

1. Create a project at https://console.firebase.google.com.
2. In **Authentication**, enable Email/Password.
3. In **Firestore Database**, create a database (production mode).
4. Make yourself admin (see **Who is admin** above).
5. In **Project settings → Your apps**, add a Web app and copy its config into `src/app/firebase.ts`.
6. In `.firebaserc`, set your project ID.
7. In `src/app/app.config.ts`, set your currency code.
8. Deploy:

```powershell
npx firebase login
```

```powershell
npm run deploy
```

Share the `https://<project-id>.web.app` link it prints.

## Known limits

- Order prices are sent from the customer's browser, so confirm each order by phone before delivering.
- Product images are stored inside the product record as small JPEGs (Firebase Storage needs the paid plan). Move to Firebase Storage if you have many products.
