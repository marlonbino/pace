# Pace Android releases

The stable app targets Android 7 or newer. The permanent application ID is `com.marlonbino.pace.app`. The signing certificate SHA-256 is `6d2b7819ebeb4202d4bae7d70b4402445a8c3947aea28d9b01d758b8d32ccf94`. Android checks the signature at installation. Preserve the package ID, Capacitor web origin, local storage keys and backup format compatibility. The app's You tab checks the latest stable GitHub release and offers Pace.apk when the semantic version is newer.

## Beta 4 and 6 transfer

Keep the beta installed. If signed in, verify the latest backup. Set up the authenticator at https://pace-sigma-ten.vercel.app first. Old beta sign-in fields accept your password followed by a space and the six-digit authenticator code. For a guest workspace, save an export and verify that the JSON file exists before switching. You can import the guest export on the web before creating a new account, or import it in the stable guest workspace. Signing in to an existing account opens a separate workspace. Do not overwrite an existing backup with a blank or different workspace. If both copies have changes, preserve both exports before choosing a copy. There is no automatic merge.

Open the stable app. Sign in with the same email or use You → Import backup. Compare routines, history, balances and dates with the beta. Enable notifications in the stable app, test them, then disable duplicate beta notifications. Never remove or clear the beta before verification.

## Automatic releases from main

The Android workflow builds and tests Pace without signing secrets. A separate job in the pace-android environment signs the aligned artifact with apksigner. It checks the pinned certificate, stable package ID, version name, increasing version code and previous release. Only the final publishing job can create a release. It downloads the published APK again and compares the bytes. An existing version is skipped.

### One-time setup on the original signing computer

1. Keep the original key and a verified offline encrypted backup. Use the original Windows account and PowerShell 7.2+ with GitHub CLI authenticated as a repository administrator. Let the first Android run create the pace-android environment.
2. Review release/Enable-PaceSigning.ps1. It checks the certificate and restricts the environment to main. It puts a separately password-protected copy of the same key and its password into PACE_P12 and PACE_PASSWORD via GitHub CLI standard input. The original files stay on the computer. Protect main and review workflow edits because workflows on that branch can access the signing secrets.
3. From a trusted checkout run **./release/Enable-PaceSigning.ps1**. Pass -KeyDirectory if needed. This starts a new build on main. To retry a failed signing job on the current main commit instead, supply -RunId followed by the numeric workflow run ID.
4. For each release bump package.json on main and update the service worker cache and web version labels. Mobile changes also trigger builds. Verify the release download comparison in Actions. If signing fails, leave the installed app in place and rerun failed jobs after resolving the cause.

## Manual release fallback

1. Increment the three-part version in package.json, .github/workflows/android.yml, the web fallback and service worker. Update the mocked versions in mobile/layout.mjs. Keep the Android workflow run counter increasing. The new version code must exceed the last published code.
2. Build from reviewed main using Pace Android candidate. Check all tests, app ID, version, run SHA, aligned APK SHA-256 and PACE_CONTENT_DIGEST in the build log. Only sign a verified build you authorized.
3. On the signing computer run the trusted local copy of Sign-Pace.ps1 using PowerShell 7 with -KeyDirectory pointing to the protected key folder and -Digest set to the 64-character PACE_CONTENT_DIGEST. It constructs the standard Android v2 signed data for this certificate and returns only the detached signature.
4. Update release/approved.json with run (numeric run ID), commit (full candidate SHA), apkSha256, digest and signature. Push to main within artifact retention. The publisher verifies the workflow source, actual APK hash, Android signature, signer, application ID and monotonically increasing version before release. Check the published checksum and install over a previous stable build on a test device.
5. Never check in the private key or password. The encrypted PKCS#12 key uses a random password protected by Windows DPAPI. Make a separate portable encrypted backup by running Backup-Pace.ps1 from the key directory with -Destination pointing to a new .p12 on offline storage. Save its different password in a password manager. Losing the signing key breaks updates. Keep the certificate and protected original even after backing up.
