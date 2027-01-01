import { themesNames } from "../kit/names.ts";
import { type Avatar, AvatarSchema, FIRST } from "./traits.ts";

/** The figure a person made of themselves. */
export const MyAvatar = themesNames.preference<Avatar>("avatar", { version: 1, schema: AvatarSchema, default: FIRST });
