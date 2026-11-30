import { createFileRoute } from "@tanstack/react-router";

import { FriendWishlistPage } from "#/modules/prototype-pages/friend-wishlist-page.tsx";

// PROTOTYPE
const Page = () => <FriendWishlistPage friendId={Route.useParams().friendId} />;

export const Route = createFileRoute("/_authenticated/friends/$friendId")({ component: Page, ssr: false });
