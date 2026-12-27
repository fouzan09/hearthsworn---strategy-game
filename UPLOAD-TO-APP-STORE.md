# Hearthsworn: from this folder to the App Store

Do the parts in order. Tick each step as you go.
No Mac? Do parts 1 and 2, then part 3B instead of 3A. Everything after that is the same.

## Part 1. Apple account
- [ ] 1. You need an Apple Account (Apple ID) with two-factor authentication on. iPhone: Settings > your name > Sign-In & Security.
- [ ] 2. Install the **Apple Developer** app on your iPhone, sign in, and tap **Account > Enroll Now**. You can also do it at https://developer.apple.com/programs/enroll/
- [ ] 3. Choose **Individual**. Use your real legal name: the App Store shows it as the seller. You must be a legal adult where you live. If you are not, a parent has to enroll, and their name is shown.
- [ ] 4. Pay the yearly fee (US$99, shown in your own currency). Wait for Apple's email saying your membership is active.
- [ ] 5. Sign in at https://appstoreconnect.apple.com, open **Business**, and accept any agreement waiting there.
- [ ] 6. In Business, open **Agreements > Compliance > Digital Services Act** and say whether you are a trader. Apple asks everyone. It says you are unlikely to be one if you have no intention of making money from the app. If you are a trader, your address, phone and email are shown on the store page in the EU.

## Part 2. Pick your bundle ID and make a privacy page
- [ ] 7. Pick a bundle ID: the app's permanent ID. Example: `com.yourname.hearthsworn`. Small letters, no spaces. It cannot change after your first upload.
- [ ] 8. Open `appstore/privacy.html` and copy its text. Make a free page at https://sites.google.com, paste the text, replace PUT YOUR CONTACT EMAIL HERE with an email you are happy to make public, and press **Publish** so anyone can view it. Copy the link.
- [ ] 9. Add a second page called "Support" with one line: "Questions or problems? Email ..." Copy that link too.
- [ ] 10. Open both links in a private browser window. If they open without signing in, they are right.

## Part 3A. Build it with a Mac
- [ ] 11. Install **Xcode 26 or newer** from the Mac App Store. Open it once and let it install the **iOS** platform.
- [ ] 12. Install **Node.js 22 or newer** (the LTS version) from https://nodejs.org
- [ ] 13. Unzip `Hearthsworn.zip`. Open **Terminal**, type `cd ` with a space after it, drag the `hearthsworn` folder into the window, and press Return.
- [ ] 14. Run these one at a time. Wait for each to finish.
```
npm install
npm run ios
npx cap open ios
```
- [ ] 15. Xcode opens. Wait until it finishes loading packages (progress is at the top).
- [ ] 16. **Xcode > Settings > Accounts > +**, then sign in with your Apple Account.
- [ ] 17. Click the blue **App** icon at the top of the left bar. Under TARGETS click **App**, then **Signing & Capabilities**.
- [ ] 18. Tick **Automatically manage signing**, choose your **Team**, and change **Bundle Identifier** to yours from step 7.
- [ ] 19. Plug in your iPhone and tap **Trust**. On the iPhone turn on **Settings > Privacy & Security > Developer Mode**. It restarts.
- [ ] 20. Choose your iPhone at the top of Xcode and press the **Run** triangle. The game opens on your phone.
- [ ] 21. Play it using the checklist at the bottom. Do not skip this.
- [ ] 22. Do part 4 now (create the app page), then come back here.
- [ ] 23. At the top of Xcode, change your iPhone to **Any iOS Device (arm64)**.
- [ ] 24. **Product > Archive**. Wait for the Organizer window.
- [ ] 25. **Distribute App > App Store Connect > Distribute** (some versions say Upload). Wait for "Upload Successful".

## Part 3B. Build it without a Mac
GitHub rents you a Mac for the build. This route has not been run yet, so the first try may need a small fix.
- [ ] 11. At https://developer.apple.com/account open **Certificates, Identifiers & Profiles > Identifiers > +**, choose **App IDs > App**, and register your bundle ID as **Explicit**. No capabilities needed.
- [ ] 12. Do part 4 now (create the app page), then come back here.
- [ ] 13. In App Store Connect open **Users and Access > Integrations > App Store Connect API**. Make a **Team key** with the **Admin** role. Download the `.p8` file (you can only download it once) and note the **Key ID** and **Issuer ID**. Never share this file.
- [ ] 14. Sign in to https://github.com.
- [ ] 15. The game is already in your repository, so there is nothing to upload.
- [ ] 16. On github.com open the repository, then **Settings > Secrets and variables > Actions**. Under **Secrets** add:

| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | developer.apple.com/account > Membership details |
| `ASC_KEY_ID` | Key ID from step 13 |
| `ASC_ISSUER_ID` | Issuer ID from step 13 |
| `ASC_KEY_P8` | open the `.p8` in a text editor and paste all of it |

- [ ] 17. Under **Variables** add `BUNDLE_ID` with your bundle ID.
- [ ] 18. **Actions > iOS > Run workflow**. A green tick means the build was sent to Apple. If it is red, open it and copy the last lines of the error.

## Part 4. Create the app page
- [ ] 26. App Store Connect > **Apps > + > New App**.
- [ ] 27. Platform **iOS**. Name **Hearthsworn**. Language **English**. Bundle ID: yours. SKU: `hearthsworn1`. **Full Access**. Press **Create**.
  - If the name is taken, try "Hearthsworn: Ember War".
  - If your bundle ID is not in the list, on a Mac finish step 18 first. Without a Mac, finish step 11 of part 3B.

## Part 5. Test with TestFlight
- [ ] 28. Open your app > **TestFlight**. A new build can take a while to finish processing. Apple emails you.
- [ ] 29. Under **Internal Testing** press **+**, make a group, and add yourself. Install **TestFlight** on your iPhone and open the invite.
- [ ] 30. Play it again with the checklist. To send it to friends, make an **External Testing** group. Apple reviews the first build before friends can play.

## Part 6. Fill in the store page
The text to copy is in `appstore/listing.md`.
- [ ] 31. **App Information**: subtitle, category **Games** (Strategy, Action), and Content Rights: it contains no third-party content you lack rights to.
- [ ] 32. **App Information > Age Ratings > Set Up Age Ratings**: use the answers in `listing.md`.
- [ ] 33. **App Privacy**: press **Get Started**, choose **No, we do not collect data from this app**, and save. If you see a **Publish** button, press it. Then press **Edit** next to Privacy Policy and paste your link from step 8.
- [ ] 34. **Pricing and Availability**: choose the price (Free is simplest) and the countries. A paid app also needs the Paid Apps agreement, bank and tax forms in **Business**.
- [ ] 35. Click **1.0 Prepare for Submission**. Drag in the screenshots, in number order:
  - iPhone **medium** display (6.3-inch), the required one: `appstore/screenshots/iphone-6.3`
  - iPhone **large** display (6.9-inch), optional but good: `appstore/screenshots/iphone-6.9`
  - iPad **13-inch**, required: `appstore/screenshots/ipad-13`
- [ ] 36. Paste the promotional text, description and keywords. Add the support link from step 9. Copyright: `2026 Your Name` (or the year you release).
- [ ] 37. Under **Build** press **+** and choose your build.
- [ ] 38. Under **App Review Information** turn **Sign-in required** off. Add your name, phone and email. Paste the review notes from `listing.md`.
- [ ] 39. Under **Version Release** choose **Manually release** if you want to pick the moment.
- [ ] 40. Press **Save**.

## Part 7. Submit
- [ ] 41. Press **Add for Review**. If something is missing, it tells you what.
- [ ] 42. Press **Submit for Review**.
- [ ] 43. Wait for the email. If approved and you chose manual, press **Release This Version**. It can take up to a day to show in search.
- [ ] 44. If rejected, read the message in App Store Connect. It is usually fixable. Reply there or fix it and submit again.

## Play checklist (on a real iPhone)
- [ ] Opens with no black screen, and nothing is hidden behind the notch
- [ ] Music and sounds play, and come back after you lock and unlock the phone
- [ ] A big battle stays smooth. If not: Settings in the game > Detail > Medium or Low
- [ ] Sword, shield, dodge, hearthfire and the weapon powers all work by touch
- [ ] Bazaar, the Queen, calling heroes and a siege all work
- [ ] Close the app fully and open it: your save is still there
- [ ] Works in Airplane Mode
- [ ] Play 15 minutes: no crash, and the phone is not too hot
- [ ] If you have an iPad, try it there too. Apple may review on one.

## Sending an update later
1. Change the game, then run `npm run ios`.
2. In Xcode, target App > **General**: raise **Version** (1.1) and **Build** (2). Every upload needs a new Build number.
3. Archive and upload as before. In App Store Connect press **+** next to the version, write what's new, choose the build, and submit.
