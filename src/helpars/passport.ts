import passport from "passport";
import {Strategy as GoogleStrategy} from "passport-google-oauth20";
import config from "../config";


passport.use(
    new GoogleStrategy(
        {
            clientID: config.google_client_id!,
            clientSecret: config.google_client_secret!,
            callbackURL: `${config.callback_url}/auth/callback/google`,
        },
        async (_, __, profile, done) => {
            try {
                console.log(profile)

                if (profile.emails) {
                    const data = {
                        uniqueId: profile.id,
                        email: profile.emails?.[0].value || "",
                        name: profile.displayName,
                        profileImage: profile.photos?.[0].value || "",
                    }
                    done(null, data);
                }
            } catch (err) {
                done(err, false);
            }
        }
    )
);

export default passport;