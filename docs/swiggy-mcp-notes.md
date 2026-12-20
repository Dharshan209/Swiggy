# Swiggy MCP — integration notes (for a Next.js web app)

Source: https://mcp.swiggy.com/builders/ (docs fetched via WebFetch on 2026-12-20).

**Caveat on fidelity:** WebFetch returns model-summarised pages, not raw markdown. Names, params, endpoints and numbers below are as reported by those summaries. Code snippets and JSON marked `INFERRED` are NOT from the docs. Anything the pages did not state is `NOT DOCUMENTED`. Re-verify anything critical against the raw `.md` pages before shipping.

---------------------------------------------------------------------

## 1. Connection

- Transport: **Streamable HTTP, JSON-RPC 2.0**, run in **stateless JSON mode**. There are no SSE streams, no server notifications and **no `Mcp-Session-Id`**. Each request gets a fresh server instance and carries its own Bearer token. There is no stdio option.
- One session (initialize handshake) **per server**. Each server has its own tool list.
- Endpoints (all `POST`):
  - Food: `https://mcp.swiggy.com/food`
  - Instamart: `https://mcp.swiggy.com/im`
  - Dineout: `https://mcp.swiggy.com/dineout`
  - Scenes: `https://mcp.swiggy.com/scenes`
- Staging: `https://mcp-staging.swiggy.com/{server}`. It uses seeded data and places no real orders (docs/operate/access).
- Headers:
  - `Authorization: Bearer <access_token>` is implied.
  - `Accept`, `Content-Type` and `MCP-Protocol-Version`: NOT DOCUMENTED. The SDK sets them. For raw HTTP, use the standard Streamable HTTP values (`Content-Type: application/json`, `Accept: application/json, text/event-stream`) — INFERRED.
- Lifecycle: `initialize` → `notifications/initialized` → `tools/list` → `tools/call`.
  - 1.x SDKs negotiate the protocol version automatically (2024/2025 revisions). The 2026-07-28 revision is available where the server enables it.
- Methods supported: `initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read`. `resources/templates/list`, `prompts/list` and `prompts/get` return empty results.
- Capabilities: `tools` (active), `resources` (active, used for widgets at `ui://widget/...`; read from the **same server** that returned the tool), `prompts` (advertised, empty).
- **`tools/list` is per-user.** Read the live list and don't hard-code tool names.
- JSON-RPC request/response examples: the protocol page shows NONE. The only raw JSON-RPC example in the docs is a `tools/call` body on the tool pages:
```json
{"jsonrpc":"2.0","method":"tools/call","params":{"name":"fetch_food_coupons","arguments":{"restaurantId":"rest_42","addressId":"addr_01HXYZ"}},"id":1}
```

### Node/TS client (per connect-with-mcp-sdk page; code reconstructed from its description, so INFERRED)
- Packages: `@modelcontextprotocol/sdk` 1.x (TS) or `mcp` 1.x (Python).
- Imports: `Client` from the SDK client index module. `StreamableHTTPClientTransport` from `.../client/streamableHttp.js`. You supply your own `OAuthClientProvider` implementation.
- Flow:
```ts
// INFERRED shape
const transport = new StreamableHTTPClientTransport(new URL("https://mcp.swiggy.com/food"), { authProvider });
const client = new Client({ name: "my-app", version: "1.0.0" });
try { await client.connect(transport); }
catch (e) {
  if (e instanceof UnauthorizedError) {
    // user was redirected to authorize; on callback:
    await transport.finishAuth(codeFromRedirect);
    // A transport cannot be reused once started: build a NEW transport with the same provider
    const t2 = new StreamableHTTPClientTransport(url, { authProvider });
    await client.connect(t2); // (use a fresh Client if needed)
  }
}
const tools = await client.listTools();
const res = await client.callTool({ name: "search_restaurants", arguments: { query: "biryani", addressId } });
```
- Bearer-token alternative (no provider): pass `requestInit: { headers: { Authorization: "Bearer ..." } }` at transport creation. The header is captured at creation, so after a 401 **build a new transport** with the refreshed token.
- Widgets (optional): `listResources()` / `readResource("ui://widget/...")` on the same server session. Clients that don't render widgets can ignore them.
- First tool call suggested in the developer quickstart: `callTool({name:"get_addresses", arguments:{}})`, with data in `result.structuredContent`.

### Reading results (build/read-tool-results)
- `CallToolResult` has `structuredContent` (machine-readable) and `content` (text for an LLM, which may be prose or JSON, so don't parse it blindly).
- Food and Instamart **always** include `structuredContent`. Dineout and Scenes **may omit it**, and then the JSON envelope is in `content[0].text`.
- Recommended helper `readToolData(result)`:
  1. Throw if `isError`, or if either payload has `success:false` + `error`.
  2. Return `structuredContent` if non-empty.
  3. Else parse `content[0].text` as the envelope and return `data` merged with sibling fields (fields in `data` win).
  4. Throw if nothing is machine-readable.
- Envelopes:
  - Success: `{"success":true,"data":{...},"message":"optional"}`
  - Failure: `{"success":false,"error":{"message":"...","reportId":"ERR-ABC123-DE45","reportHint":"..."}}`. `reportId` and `reportHint` are optional.
  - Food/Instamart put the error in `structuredContent`. Dineout/Scenes put it in the first `content` text block.
- Tool pages say the payload sits under `structuredContent.data`. The `get_addresses` example in read-tool-results shows `addresses`/`pagination`/`resolution` directly in `structuredContent`. So **handle both `structuredContent.data.*` and `structuredContent.*`**.

### Multi-turn / cart state (agent-patterns/multi-turn-state)
- Carts are **server-side**, tied to the authenticated user. Don't store cart IDs or contents between turns.
- Call `get_*_cart` before any mutation or order, because the user may have edited the cart in the Swiggy app.
- A **Food cart is tied to one restaurant**. Adding from another restaurant replaces the cart, so warn the user first.
- Instamart: call `clear_cart` before switching address.
- The 4 servers have separate carts and orders but **share one OAuth token**.
- Carts have a TTL. The page says a stale cart may return `CART_EXPIRED`, but errors.md does not define that code (see §5).
- Don't cache cart state: prices, stock and coupons change.

---------------------------------------------------------------------

## 2. Auth (start/authenticate, start/developer)

- OAuth 2.1 + PKCE (**S256**), with Dynamic Client Registration (RFC 7591). You do not apply for a client ID.
- Base: `https://mcp.swiggy.com`
  - `GET /auth/authorize`
  - `POST /auth/token`
  - `POST /auth/register` (DCR)
  - `POST /auth/logout` (revokes session)
  - Discovery: `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource`
  - `/auth/send-otp` and `/auth/verify-otp` are internal, not public contract.
- DCR request/response body: NOT DOCUMENTED. The page only says clients call it transparently, and the SDK does this.
- Authorize params: `response_type=code`, `client_id` (from DCR), `redirect_uri`, `code_challenge`, `code_challenge_method=S256`, `state`, `scope` (example: `mcp:tools`). `resource`: NOT DOCUMENTED.
- Scopes (v1): `mcp:tools`, `mcp:resources`, `mcp:prompts`. They are server-level, with no read/write split.
- Token exchange: `POST https://mcp.swiggy.com/auth/token` with **`Content-Type: application/json`** (not form-encoded).
  - authorization_code body: `{grant_type:"authorization_code", code, code_verifier, redirect_uri}`
  - refresh body: `{grant_type:"refresh_token", refresh_token}`. `user_id` is optional and must match the token's user if sent. No Authorization header is needed.
  - Response: `access_token`, `refresh_token`, `token_type:"Bearer"`, `expires_in`, `scope`.
  - Token endpoint auth method: no client secret mentioned, so PKCE only (public client).
  - Grant types: `authorization_code`, `refresh_token`.
- Lifetimes:
  - Access token: **5 days** (`expires_in` 432000).
  - Refresh token: **30 days** from each refresh. It **rotates on every refresh**, so persist only the latest.
  - User session: 30 days idle, sliding.
  - Authorization code: 120 s, single use.
  - (The refresh example response shows `expires_in` 2592000, which is the 30 days refresh figure.)
- `invalid_grant` on refresh: don't retry, re-run authorization.
- Troubleshooting: 401 on every call → re-authorize. 401 later → refresh, then re-authorize. 419 → session revoked, full re-auth. 403 → scope too narrow. Stuck on /authorize → `redirect_uri` not on the allowlist.
- Redirect URIs: **HTTPS required, except `http://localhost`**. Matching is exact, with no wildcards. New URIs and custom schemes go to builders@swiggy.in. The allowlist is registered during application review. The developer page says steps 1–5 of the quickstart run on localhost without approval.
- User experience: a browser consent screen where the user signs in with **phone number + OTP** (Swiggy account).
- Token storage guidance: memory or a secure store, persist only the latest refresh token, never log tokens, HTTPS only.
- Access: invite-based in v1. Apply at `mcp.swiggy.com/builders/access/` (a demo video link helps) or email builders@swiggy.in. **Staging first, production after ≥48 h of working staging.** Enterprise/platform deals take 4+ weeks.

---------------------------------------------------------------------

## 3. Tool reference

General: session credentials are never passed as tool args. IDs must be passed back **exactly** as returned. **Price units:** the docs mostly say NOT DOCUMENTED per field. Only these are stated: `coupon_discount` in apply_food_coupon is rupees; get_available_slots `bookingPrice` is "₹ cover charge"; the order-groceries recipe says "Amounts are in Indian rupees (₹)" and min cart ₹99; the order-food recipe says the cart cap is ₹1000 against `pricing.to_pay`. Nothing says paise. **Assume rupees but verify against a live response.** Fields may arrive as number OR string.

### 3.1 FOOD (`POST /food`)

**search_restaurants** (read)
- Inputs: `query` string REQUIRED (restaurant name or cuisine); `addressId` string opt (from get_addresses); `latitude`,`longitude` number opt (together; guest ok); `offset` number opt (default 0, from `nextOffset`); `filters` string[] opt (IDs copied from `availableFilters` of a prior response; same group OR, different groups AND); `sortKey` string opt (from `sorts`).
- Output (`data`): `restaurants[]` { `id`, `name`, `cuisines`, `avgRating`, `totalRatings`, `costForTwo`, `areaName`, `distanceKm`, `deliveryTimeMinutes`, `deliveryTimeRange`, `veg`, `offer`, `imageUrl`, `availabilityStatus` (recipe filters on "OPEN"), `nextOpenTime` }. Only `name` and `cuisines` are always present. Also `dishes[]` { `id`, `name`, `price`, `isVeg`, `description`, `imageUrl`, `category`, `inStock`, `restaurantId`, `restaurantName`, `restaurantRating`, `restaurantAreaName`, `deliveryTimeMinutes` }, plus `nextOffset`, `query`, `totalRestaurants`, `hasMore`. `price` unit NOT DOCUMENTED.
- Example (INFERRED, minimal):
```json
{"success":true,"data":{"restaurants":[{"id":"rest_42","name":"Biryani House","cuisines":["Biryani"],"avgRating":4.3,"totalRatings":"1.2K","costForTwo":"₹400 for two","areaName":"Koramangala","distanceKm":2.1,"deliveryTimeMinutes":30,"veg":false,"imageUrl":"https://...","availabilityStatus":"OPEN"}],"dishes":[],"nextOffset":10,"totalRestaurants":24,"hasMore":true}}
```

**get_restaurant_menu** (read, compact, paginated by category)
- Inputs: `restaurantId` string REQUIRED; location REQUIRED via `addressId` OR `latitude`+`longitude`; `page` number (default 1); `pageSize` number (categories per page, default 5, **max 8**).
- Output (`data`): `restaurant` { `id`, `name`, `city`, `areaName`, `cuisines[]`, `avgRating`, `avgRatingString`, `totalRatingsString`, `costForTwoMessage`, `isOpen`, `deliveryTime` (number), `slaString`, `address`, `imageUrl` }. `categories[]` is either a standard category { `title`, `categoryId`, `imageUrl`, `totalItems`, `hasMoreItems`, `items[]` } or a nested one { `title`, `categoryId`, `imageUrl`, `subcategories[]` (max 5), `totalSubcategories` }. Each item: { `id`, `name`, `description`, `price` (number), `inStock` (number), `isVeg`, `isBestseller`, `rating` (string), `imageUrl`, `hasVariants`, `hasAddons` }. Also `totalCategories`, `page`, `pageSize`, `hasMore`.
- Max 10 dishes per category. If `hasMoreItems`, use `search_menu`. Variants and addons are NOT in this tool: use `search_menu` with `restaurantIdOfAddedItem`.
- Example (INFERRED, minimal):
```json
{"success":true,"data":{"restaurant":{"id":"rest_42","name":"Biryani House","isOpen":true,"deliveryTime":30,"avgRating":4.3,"imageUrl":"https://..."},"categories":[{"title":"Biryani","categoryId":"c1","totalItems":12,"hasMoreItems":true,"items":[{"id":"mi_1","name":"Chicken Dum Biryani","price":249,"isVeg":false,"inStock":1,"hasVariants":true,"hasAddons":false,"imageUrl":"https://..."}]}],"totalCategories":8,"page":1,"pageSize":5,"hasMore":true}}
```

**search_menu** (read; primary dish search)
- Inputs: `query` string REQUIRED; `addressId` | `latitude`+`longitude`; `restaurantIdOfAddedItem` string opt (scope to one restaurant); `vegFilter` 0|1 opt (**1 = veg only; there is NO non-veg-only filter**); `offset` number (default 0).
- Output (`data`): `items[]` (MenuItemSummary), `query`, `restaurantIdOfAddedItem`, `totalItems`, `hasMore`, `nextOffset`.
- MenuItemSummary: `name`, `price` (number), `isVeg`, `menu_item_id`, `inStock` (number), `restaurant_id`, `restaurant_name`, `imageUrl`, `rating`, `totalRatings`, `hasVariants`, `hasAddons`, `isBestseller`, `priceModel` ("additive"|"combination"), `variations[]` (legacy), `variantsV2[]` (newer), `addons[]`. **The inner shapes of variations/variantsV2/addons are NOT DOCUMENTED.** Also, the ID is `menu_item_id` here but `id` in menu/search_restaurants. In update_food_cart, the recipe passes `menu_item_id`.
- No example in the docs. Example (INFERRED):
```json
{"success":true,"data":{"items":[{"menu_item_id":"mi_1","name":"Chicken Dum Biryani","price":249,"isVeg":false,"inStock":1,"restaurant_id":"rest_42","restaurant_name":"Biryani House","hasVariants":true,"hasAddons":false,"variantsV2":[]}],"query":"biryani","totalItems":1,"hasMore":false}}
```

**update_food_cart** (mutating)
- Inputs: `restaurantId` string REQUIRED; `cartItems` object[] REQUIRED (element schema not defined on the page; the recipe uses `{menu_item_id, quantity}`; per page notes use **either `variants` or `variantsV2`, never both**, matching what search_menu returned); `addressId` | `latitude`+`longitude` opt; `restaurantName` opt; `cutleryOptIn` bool opt (omit = unchanged).
- Rules: one restaurant per cart (a different `restaurantId` **replaces the cart silently**). The tool renders no UI, so call `get_food_cart` after. Treat a coupon as applied only if `coupon_discount > 0`.
- Output: same shape as get_food_cart `data` (below), plus `modifier_issue` (string, when an addon/variant is invalid), `statusCode`, `statusMessage`.

**get_food_cart** (read)
- Inputs: `addressId` string REQUIRED; `restaurantName` string opt.
- Output: `data` { `cart_id`, `result`, `item_count`, `restaurant` { `id`, `name`, `area`, `deliverySubtitle` }, `items[]` { `menu_item_id`, `name`, `imageUrl`, `quantity`, `is_veg`, `subtotal`, `total`, `final_price`, `in_stock`, `variants`, `addons`, `valid_addons` }, `pricing` { `item_total`, `delivery_charge`, `delivery_charge_strikeoff`, `taxes_and_charges`, `to_pay` }, `offers` { `coupon_applied`, `coupon_discount`, `free_delivery_applied` } }. Top level: `addressId`, `availablePaymentMethods`, `paymentOptions`, `gpoError`.
- Example (INFERRED, minimal):
```json
{"success":true,"data":{"cart_id":"cart_1","item_count":1,"restaurant":{"id":"rest_42","name":"Biryani House"},"items":[{"menu_item_id":"mi_1","name":"Chicken Dum Biryani","quantity":1,"is_veg":false,"final_price":249,"in_stock":true}],"pricing":{"item_total":249,"delivery_charge":30,"taxes_and_charges":20,"to_pay":299},"offers":{"coupon_applied":null,"coupon_discount":0,"free_delivery_applied":false}}}
```

**flush_food_cart** (mutating): no inputs. Output: optional `statusCode`, `statusMessage`, `success`, `message`.

**fetch_food_coupons** (read): `restaurantId` REQUIRED, `addressId` REQUIRED, `couponCode` opt. Output: `status_message`, `coupon_sections[]` { `title`, `type`, `coupons[]` { `id` (= the code), `applicable`, `title`, `subtitle`, `description`, `ribbon_text`, `terms_and_conditions` {title, bullet_texts} } }, `summary` { `total_coupons`, `applicable_coupons`, `sections_count`, `filter_applied`: "COD only" }. **Only COD-valid coupons are returned.**

**apply_food_coupon** (mutating): `couponCode` REQUIRED, `addressId` REQUIRED, `cartId` opt. Output: `statusCode`, `statusMessage`, `data` { `cart_id`, `result`, `pricing` { `item_total`, `delivery_fee`, `packaging_fee`, `taxes`, `coupon_discount` (₹), `to_pay` }, `offers` { `coupon_applied`, `coupon_discount` }, `item_count` }. Note the pricing key names differ from get_food_cart (`delivery_fee`/`taxes` vs `delivery_charge`/`taxes_and_charges`).

**get_addresses** (read): all opt: `page` (default 1), `pageSize` (default and max 10), `explicitAddressId`, `selectedAddressId`, `latitude`+`longitude`. Output: `addresses[]` { `id`, `addressLine`, `phoneNumber`, `addressCategory`, `addressTag` }, `pagination` { `page`, `pageSize`, `total`, `totalPages`, `hasMore` }, `resolution` { `defaultAddressId`, `resolutionSource` (`explicit_user_address`|`user_selected_address`|`ranked_saved_address`|`requested_address_not_found`|`no_saved_address`), `needsUserClarification`, `candidateAddressIds`, `scoreUsed` }. Lat/lng are **not** returned.

**create_address** (mutating): `fullAddress` REQ; `addressLine` REQ; `addressLine2` REQ (`""` if none); `locality` opt; `city` REQ; `postalCode` REQ; `latitude`,`longitude` opt (auto-resolved); `addressCategory` REQ enum `HOME|WORK|OFFICE|FRIENDS_AND_FAMILY|OTHER`; `addressTag` opt; `userName` REQ; `userPhone` REQ (10 digits, no +91); `receiverName`, `receiverPhone` opt. Output: `{addressId}`.

**get_payment_options** (read): `addressId` string opt (recommended for Food UPI). Output `PaymentOptionsView`: `platforms` { `mobile` (UPI apps), `desktop` (QR) } each { `groupName`, `methods[]` }, `cod`/`reservePay` { `available`, `id`, `displayName` }, `swiggyMoney` { `available`, `id` ("SwiggyPay"), `displayName` }, `agenticPaymentEligible` (bool), `allMethods[]` (PaymentMethod: `id`, `groupName`, `displayName`, `kind` "intent"|"qr", `iconUrl`, `enabled`), `paymentAmount` (string|null), `addressId`, `placeOrderToolName` ("place_food_order").

**place_food_order** (mutating, NOT idempotent)
- Inputs: `addressId` REQ; `paymentMethod` string opt (values named: UPI, Cash/COD, SwiggyPay; enum not formally listed; the recipe uses `"Cash"`); `intentApp` opt (UPI app id; only if the cart response says so); `generateUPIQR` bool opt; `noteToRestaurant` string opt.
- Output, Cash/SwiggyPay (placed immediately): `orderId`, `status` ("CONFIRMED"), `normalizedStatus` ("success"), `items[]` {`item_id`,`name`,`quantity`,`total`,`subtotal`,`final_price`}, `restaurantName`, `restaurantAddress`, `totalAmount`, `estimatedDelivery`, `deliveryAddress`.
- Output, UPI (pending): `orderId`, `paasId`, `transactionId`, `upiIntentUrl`, `bridgeUrl`, `isQrFlow`, `pollingIntervalInMs`, `maxTimeToPollForInMs`, `paymentMethod`:"UPI", `status`:"PENDING_PAYMENT", `normalizedStatus`:"pending", optional `totalAmount`, `addressId`, `cartId`, `lat`, `lng`.
- Rules: confirm cart and total with the user first. UPI PENDING_PAYMENT means NOT placed, so poll `check_payment_status` then `confirm_order`. On timeout or error, do NOT re-call: check `get_food_orders(activeOnly=true)`. **Cancellation: no tool. Tell the user to cancel in the Swiggy app.** COD: placed immediately, and the user can pay in the Swiggy app or on delivery.

**check_payment_status** (UPI poll; one iteration, ~19 s long-poll): `paasId` REQ (not a method name); `orderId`, `addressId`, `cartId`, `lat`, `lng` opt (Food: echo from place_food_order). Output: `paasId`, `status`, `terminal`, `isTerminalSuccess`, `isTerminalFailure`, `confirmed` (if true don't call confirm_order), `orderStatus`, `cartTotal`, `orderId`, `addressId`, `cartId`, `lat`, `lng`. Status values seen only in the UPI recipe: `pending`, `failed`, `cancelled`, `refund-initiated`, `cart_changed`.

**confirm_order**: `orderId` REQ; Food: `addressId` REQ, `cartId` recommended, `lat`/`lng` only if echoed. `transactionId`/`paasId` are for Instamart/Dineout only. Output: `orderId`, `paasId`, `orderStatus`, `result` ("success"|"failed"|"pending"). Idempotent for the same identifiers.

**get_food_orders** (read): `addressId` REQ (only resolves coords, doesn't filter); `activeOnly` bool (default false); `orderCount` (default 5, max 15). Output: `orders[]` { `orderId`, `restaurantId`, `restaurantName`, `restaurantAreaName`, `orderTotal` (string), `orderStatus`, `orderDeliveryStatus`, `orderType`, `orderedItems` (string), `orderedTime`, `isActiveOrder`, `actions[]` {type, priority, title, isEnabled, reorderMeta?, rateDeliveryMeta?} }, `statusMessage`.

**get_food_order_details** (read): `orderId` REQ. Output `data.order`: `order_id`, `restaurant_*`, `order_time`, `confirmed_time`, `order_status`, `post_status`, `order_type`, `delivery_address`, `order_items[]` {`item_id`,`name`,`is_veg`,`quantity`,`base_price`,`final_price`,`subtotal`,`total`,`packing_charges`,variants,addons…}, `item_total`, `order_total`, `order_tax`, `order_discount`, `coupon_discount`, `order_delivery_charge`, `charges`, `payment_method`, `is_cancellable`, `is_reorderable_order`.

**track_food_order** (read): `orderId` opt (omit = all active orders). Output `data.orders[]`: `orderId`, `title`, `subtitle`, `etaText`, `orderStatus`, `progressPercentage` (string), `pollingDuration`, `icon`, `businessLine`. Includes a track URL `https://www.swiggy.com/track-order/<orderId>`. Poll ≥10 s apart.

**get_food_delivery_status** (read): `orderId` REQ. Output: `orderId`, `deliveryBy` (epoch ms | null), `serverNow` (epoch ms), `etaText`, `cancelled`, `delivered`, `disabled` (true = live ETA off, use track_food_order), `statusText`, `pollIntervalSec` (seconds).

### 3.2 INSTAMART (`POST /im`)

**get_addresses**: same params and output as Food (see above).

**search_products** (read): `query` REQ; `addressId` opt; `latitude` (-90..90), `longitude` (-180..180) for guests; `offset` (default 0); `filters` string[] (`group:value` from `availableFilters`). Output: `nextOffset` (string), `products[]` { `displayName`, `brand`, `productId`, `parentProductId`, `inStock`, `isAvail`, `isPromoted`, `badges[]`, `variations[]` { `spinId`, `skuId`, `displayName`, `brandName`, `quantityDescription`, `price` { `mrp`, `offerPrice`, `unitLevelPrice` }, `isInStockAndAvailable`, `imageUrl`, `rating` {value,count}, `sla` {value,unit}, `vegClassifier`, `maxQuantity`, `maxQuantityMessage` } }, `similarProducts[]`. **You add variations (spinId + skuId), not parent products.** Price unit is NOT DOCUMENTED (recipe says ₹). `availableFilters` isn't in the schema listing but is referenced.
- Example (INFERRED, minimal):
```json
{"success":true,"data":{"nextOffset":"20","products":[{"displayName":"Banana Robusta","brand":"","productId":"p1","parentProductId":"pp1","inStock":true,"isAvail":true,"variations":[{"spinId":"spin_42","skuId":"sku_88","quantityDescription":"6 pcs","price":{"mrp":60,"offerPrice":49},"isInStockAndAvailable":true,"imageUrl":"https://...","vegClassifier":"VEG","maxQuantity":5}]}]}}
```

**update_cart** (mutating): `items` object[] REQ (min 1; **full desired list, replaces the cart; omitted items are removed**): `{spinId, skuId, quantity}`; `selectedAddressId` opt (signed-in); `latitude`,`longitude` (guest). Output: base cart (same as get_cart) + `removedOutOfStockItems[]`, `reducedQuantityItems[]` {spinId,itemName,requestedQuantity,cappedQuantity,reason}.

**get_cart** (read): no inputs. Output: `cartTotalAmount` (string), `items[]` { `itemName`, `itemVariant`, `quantity`, `isInStockAndAvailable`, `mrp`, `discountedFinalPrice` (numbers), `spinId`, `skuId`, `productId`, `storeId`, `imageUrl`, `maxQuantity`, `maxQuantityMessage` }, `billBreakdown` { `lineItems[]` {label,value}, `toPay` {label,value} }, `selectedAddress`, `selectedAddressDetails`, `cartId`, `addressWarning`, `unserviceableItems`, `cartAbsent`, `cartAbsentReason`, `cartWarning` {statusCode,message}, `superData`, `availablePaymentMethods`, `paymentOptions`, `gpoError`.

**clear_cart** (mutating): no inputs. Output: `{verified:true}` or `{verified:null, acknowledged:true}`.

**your_go_to_items** (read): `addressId` REQ; `offset` (default 0). Output: same product shape as search_products (`products`, `similarProducts`, `nextOffset`).

**checkout** (mutating, NOT idempotent): `addressId` REQ; `paymentMethod` opt ("UPI" | "Cash"/"COD" | "SwiggyPay"; the recipe uses `"COD"`); `intentApp` opt (UPI only); `generateUPIQR` opt (only if QR method exists); `confirmDuplicate` opt (only after an explicit duplicate rejection and user OK). Output: single order {`orderId`,`status`,`paymentMethod`,`cartTotal`,`addressId`,`deliveryAddress`,`deliveryLabel`}, OR multi-store {`orders[]`,`orderCount`,`successCount`,`failureCount`,`allSucceeded`,…}, OR UPI pending (same fields as place_food_order). Cancellation: no tool. **Call Swiggy customer care 080-67466729.**

Other Instamart tools referenced in recipes but whose pages were not in the task list and were not fetched: `get_payment_options`, `get_orders`, `get_delivery_status` (`orderId`, `addressId`; returns `etaText`, `delivered`, `cancelled`, `disabled`, `pollIntervalSec`), `track_order`.

### 3.3 DINEOUT (`POST /dineout`)

**search_restaurants_dineout** (read): `query` REQ (single term, not a full sentence); `latitude` REQ; `longitude` REQ (of the city or area searched; ask the user if not known); `entityType` opt enum `locality|CUISINE|RESTAURANT_CATEGORY|ambience_tags`; `limit` (default 10, max 30); `offset`; `filters` string[] (`group:value` from `availableFilters`); `sortKey` (from `availableSorts`). Output: `restaurants[]` { `id`, `name`, `cuisine[]`, `locality`, `area`, `rating` {value (string), count}, `costForTwo` (string, currency not stated), `imageUrl`, `distance` (string, unit not stated), `highlights[]`, `offers[]` {offerTitle, offerDescription}, `bankOffers[]`, `vendorHighlights[]` {type,text}, `availableDeals[]` {dealTitle, ticketId} }, `latitude`, `longitude`, `total`, `offset`, `nextOffset`. The docs' own example is "illustrative" (invented values):
```json
{"success":true,"data":{"restaurants":[{"id":"example-123","name":"Example Biryani House","cuisine":["Biryani","North Indian"],"locality":"Koramangala","area":"Bangalore","rating":{"value":"4.3","count":1200},"costForTwo":"800","distance":"2.1 km","availableDeals":[{"dealTitle":"Lunch deal","ticketId":55}]}],"latitude":12.9716,"longitude":77.5946,"total":24,"offset":0,"nextOffset":10}}
```

**get_restaurant_details** (read): `restaurantId`, `latitude`, `longitude` (all REQ). Output `data.restaurant` { `id`, `restaurantId`, `name`, `cuisines`, `locality`, `area`, `address`, `timings` (string), `avgRating`, `totalRatings`, `costForTwo`, `distance`, `imageUrl`, `description`, `mastheadImageUrls[]`, `partnerType` ("PR"|"NPR"), `deals[]` { `id`, `title`, `description`, `slotGroupName`, `discountPercentage`, `coverCharge`, `offerCategory` ("prebooking"|"walkin"), … } }, `menuImages[]` {imageUrl,label}, `menuImageGroups[]`, `amenities[]`, `locationMapUrl`. Response is nested: `data.statusCode`, `data.statusMessage`, `data.data.{restaurant,…}` as shown in the docs' example.

**get_available_slots** (read): `restaurantId`, `date` ("YYYY-MM-DD" or an epoch string), `latitude`, `longitude` (all REQ). One call returns breakfast/lunch/dinner slots for **up to 7 days** from `date`. Output `data`: `restaurantId`, `date`, `latitude`, `longitude`, `restaurantName`, `guestCount`, `slots[]` { `slotId` (number), `reservationTime` (epoch), `displayTime` ("10:00 AM"), `dateStr`, `slotGroupName` ("Breakfast"|"Lunch"|"Dinner"), `availableInventory`, `isFree`, `subText`, `daySubtext`, `deals[]` { `itemId` ("restaurantId-ticketId"), `ticketId`, `slotId`, `title`, `isFree`, `bookingPrice` (₹), `discountPercentage`, `displayFee`, `dealCategory`, `availableInventory`, `isOneExclusive`, `soldOut` } }. No example in docs. Example (INFERRED, minimal):
```json
{"success":true,"data":{"restaurantId":"rest_42","date":"2026-05-01","slots":[{"slotId":4242,"reservationTime":1735675200,"displayTime":"8:00 PM","slotGroupName":"Dinner","availableInventory":6,"deals":[{"itemId":"rest_42-ticket_7","ticketId":7,"slotId":4242,"title":"Free table booking","isFree":true,"bookingPrice":0,"soldOut":false}]}]}}
```

**book_table** (mutating, NOT idempotent): `restaurantId`, `slotId` (number), `itemId` ("restaurantId-ticketId"), `reservationTime` (number, unix), `guestCount` (1–20), `latitude`, `longitude` (all REQ); `paymentMethod` opt ("Cash"|"UPI"; omit or Cash for free); `cartKey` (paid UPI, from `create_cart` cartType "DEAL_TICKET_PURCHASE"); `intentApp`; `generateUPIQR`. Output confirmed: `orderId`, `isDineout`, `restaurantName`, `restaurantLocation`, `reservationDate`, `reservationTime`, `guestCount`, `status`. Paid: UPI pending fields (same as place_food_order). Cancellation: no tool. Use the Swiggy Dineout app or call 080-67466729. The recipe also uses `get_booking_status` (`orderId`) → `status`, `reservationDate`, `reservationTime`, `restaurantLocation` (page not fetched).

### 3.4 SCENES (`POST /scenes`)

**search_events** (read; auto-suggest, max 4): `query` REQ; `latitude`, `longitude`, `addressId` opt (addressId from `get_saved_locations`). Output `data.suggestions[]` {`eventId`,`eventName`,`location`}.

**discover_events** (read): need `latitude`+`longitude` OR `addressId`. Output `data`: `events[]` {`eventId`,`eventName`,`venueName`,`area`,`date`,`price` (string; currency not stated)}, `collectionChips[]` {`collectionIdentifier`,`label`}, echoed `latitude`,`longitude`.

**get_event_details** (read): `eventId` REQ; `latitude`,`longitude`,`addressId` opt. Output: `eventId`, `eventName`, `venueId`, `venueName`, `area`, `formattedAddress`, `venueLat`, `venueLng` (strings), `upcomingDate`, `price` (string). It is the only tool that returns `venueId`.

**list_event_shows** (read): `eventId` REQ; `venueId` opt (omit → shows across all venues, not safe to book from); `latitude`,`longitude`; `dateSummaryStartTime`/`dateSummaryEndTime` (ISO-8601, max 30 days); `showStartTime`/`showEndTime` (ISO-8601, max 5 days). Cap: 100 shows. Output `data.eventShowListing`: `venueDetails` {venueId,name,address,city,latLng}, `eventInfo` {eventId,title,description,genre,language,durationMinutes}, `dateGroupedEventShow[]` {`date`,`eventShow[]` {`showId`,`timeRange`,`show_time_unix` (epoch seconds),`show_time_ist`,`availableSeats`,`tickets[]` {`ticketId`,`ticketTitle`,`price`}}}. Next steps: `create_event_cart` → payment (Scenes is prepaid, never Cash). Other Scenes tools referenced but not fetched: `get_events_collection`, `get_saved_locations`, `get_event_venue_info`, `create_event_cart`, `place_event_order`.

Cross-server tools mentioned: `report_error` (on every server), `create_cart`, `get_payment_options`.

---------------------------------------------------------------------

## 4. Recipes

### order-food (docs list 7 core calls + optional steps; the page shows 9 call sites)
1. `get_addresses {}` → pick default (`resolution.defaultAddressId`, else `addressCategory:"Home"`, else first). If none, `create_address`.
2. `search_restaurants {addressId, query}` → keep `availabilityStatus === "OPEN"`.
3. `get_restaurant_menu {addressId, restaurantId}` → first `inStock` item (flat `items` or `subcategories[].items`).
4. `update_food_cart {addressId, restaurantId, restaurantName, cartItems:[{menu_item_id, quantity:1}]}`
5. `fetch_food_coupons {restaurantId, addressId}` (optional) → first `applicable`; `coupon.id` is the code.
6. `apply_food_coupon {couponCode, addressId}` (only if found)
7. `get_food_cart {addressId, restaurantName}` → `data.pricing.to_pay`. **The recipe throws if > 1000 (hard v1 limit on Builders Club orders).** Get an explicit user yes.
8. `place_food_order {addressId, paymentMethod:"Cash"}` → `orderId` (not idempotent; after a 5xx check `get_food_orders`).
9. `track_food_order {orderId}` → `orders[0].orderStatus`, `.etaText`. Poll ≥10 s.
- UPI variant: `get_payment_options` → `place_food_order(paymentMethod:"UPI", intentApp | generateUPIQR)` → `check_payment_status` (loop per `pollingIntervalInMs` until `maxTimeToPollForInMs`; stop on terminal) → `confirm_order` → track. If the cap is hit while still pending, call `confirm_order` once. UPI Collect and saved VPAs are NOT supported. Never ask for the user's UPI ID. Headless clients may use Cash.

### order-groceries
`get_addresses` → `your_go_to_items` (opt) → `search_products` → `update_cart {selectedAddressId, items:[{spinId,skuId,quantity}]}` (replaces the whole cart) → `get_cart` (read `billBreakdown.toPay.value`) → `checkout {addressId, paymentMethod:"COD"}` → `get_delivery_status {orderId, addressId}` (poll per `pollIntervalSec`; stop on `delivered`/`cancelled`; if `disabled`, use `track_order`, which needs lat/lng). Min cart ₹99. Amounts in ₹. ETA typically 10–20 min.

### book-a-table
`search_restaurants_dineout {latitude, longitude, query}` → `get_restaurant_details {restaurantId, latitude, longitude}` → `get_available_slots {restaurantId, date, latitude, longitude}` (pick a slot with `availableInventory>0` and a deal with `isFree && !soldOut`) → `book_table {restaurantId, slotId, itemId, reservationTime, guestCount, latitude, longitude}` → `get_booking_status {orderId}`. Free reservations only. Paid ones need `create_cart` + UPI. Show times in IST.

---------------------------------------------------------------------

## 5. Limits and rules

**Rate limits:** NO numeric limits are published ("aren't published here and may change"). There are no `X-RateLimit-*` headers. A gateway cap gives HTTP 429 with `Retry-After` (JSON-RPC `-32000`), so honor it. Poll `track_*` no faster than every 10 s. OTP endpoints are throttled separately. Email builders@swiggy.in before production-scale traffic. Notify Swiggy 7 days before big traffic events.

**Errors:**
- JSON-RPC codes: `-32001` unauthenticated or expired (re-run OAuth); `-32603` internal (backoff once, then `report_error`); `-32003` forbidden; `-32000` too many requests or method not allowed.
- HTTP: 400 (message starts `Invalid …` or `Missing …`; fix the args, don't retry); 401 (re-auth); 500 (backoff once); 502/503/504 (exponential backoff, max 5 retries); 200 + `success:false` (domain failure such as out of stock, slot gone, restaurant closed; terminal, show `message`).
- Classification is by `error.message` prefix + HTTP/JSON-RPC status. There is **no symbolic `error.code` field** and **`CART_EXPIRED` is not defined** in errors.md (only mentioned in the multi-turn page).
- Backoff: jitter, start 500 ms, double up to 8 s, max 5 retries. **Never auto-retry `place_food_order`, `checkout`, `book_table`, `place_event_order`** (no de-duplication; disable SDK or transport retries for them).
- Success-failure envelope: check both `isError` and `success:false`.

**COD / cancellation:** COD is a fallback on Food, Instamart and Dineout; Scenes is always prepaid. Cash orders are placed immediately, and the user can pay in the Swiggy app or on delivery. **No cancellation tools:** direct the user to the Swiggy app (Food) or customer care 080-67466729 (Instamart, Dineout). `get_food_order_details.is_cancellable` exists, but the docs list no cancel tool among the tools given. SwiggyPay (Swiggy Money) debits immediately. If the balance is insufficient, nothing is charged.

**Brand guidelines:**
- Do: show "Powered by Swiggy" / "Powered by Instamart" / "Powered by Dineout" (exact wording), paired with the official square logo, with each service's results, cart, order and delivery/booking status. Use headlines "Order food with Swiggy", "Shop groceries with Instamart", "Find your next table with Dineout". Min logo size 32×32 (compact 24×24), corner radius 20%, 4.5:1 text contrast, 8 clear space. Give the badge its own row on small screens. Text-only and voice channels must also name the service.
- Don't: recolor, fade, stretch or add effects to the logo; merge services into one generic attribution; replace attribution with an action label ("Book with Dineout"); claim "official app", "certified" or endorsement; use a Swiggy badge to attribute another provider's content; rely only on a global footer, tooltip or onboarding message; quote ETAs, offers or availability the response doesn't support.
- The order-placed message "Swiggy order placed successfully" is mentioned only on the place_food_order page (use it only for completed orders, not pending UPI). The brand page defines no specific message.

**Data and compliance:**
- All Swiggy-originated data (tool responses incl. restaurant, menu, order status, delivery partner info) is **treated as PII under DPDP**. Use it only to complete the user's immediate task, and keep it only as long as the session needs.
- **Caching menus/prices: NOT DOCUMENTED** (the effective rule is session-only). **Storing tokens: the authenticate page says in-memory or a secure store, and only the latest refresh token.** The data-and-compliance page has no token/address caching rules.
- Hash user identifiers at rest. Don't store full request/response bodies. Log minimally, keeping the session ID for correlation.
- No analytics, ad targeting or model training on this data without explicit consent + a DPA. Cross-border processing needs a DPA/SCCs, and non-India/Singapore regions need agreements.
- If a user deletes data or their account, delete all derived data. Swiggy deletes MCP-accessible data within 30 days of account deletion. Swiggy keeps audit logs for 90 days.
- MCP doesn't handle card data. Orders resolve to Swiggy's own checkout.

---------------------------------------------------------------------

## 6. Integration implications for a Next.js web app

- **Server-side only.** Run the MCP client in Route Handlers/Server Actions (Node runtime, not Edge). Never expose tokens to the browser. Use `StreamableHTTPClientTransport` with a custom `OAuthClientProvider`, or a Bearer `requestInit`. Because the server is stateless, a client can be created per request (connect → call → close), or cached per user for the access-token lifetime. Rebuild the transport after refreshing the token. Open one client per Swiggy server (food/im/dineout/scenes).
- **OAuth in the app:** the redirect URI is a Next route (e.g. `/api/swiggy/callback`). It must be `http://localhost:<port>/...` in dev, or an HTTPS URL allowlisted by Swiggy for deployed environments. **It is exact match, with no wildcards, so a Vercel preview URL won't work unless allowlisted.** Store PKCE verifier + state in a short-lived server session or cookie. Token exchange is JSON, not form-encoded (the SDK handles it).
- **Token storage:** the access token lasts 5 days, and the refresh token 30 days and rotates, so write back the new refresh token atomically on each refresh. Store them server-side, encrypted, keyed by app user (e.g. in a DB, not localStorage). Don't log them. This is stricter than a typical cache: the compliance page says to keep Swiggy data only for the session and to delete derived data on request.
- **Cache/persistence:** don't persist menus, prices, addresses or orders beyond the session (treat as PII). Re-read the cart (`get_food_cart`) before every mutation or order. Never cache cart state.
- **Mock mode needed:** yes. Real Swiggy needs an approved application + a real Swiggy phone/OTP login. Staging (`mcp-staging.swiggy.com`) needs allowlisting, and production comes only after 48 h of staging. Build a mock layer behind the same interface (`callTool(name,args)` returning the `{success,data}` shapes above) with fixtures for search_restaurants, get_restaurant_menu, search_menu, update_food_cart/get_food_cart, get_addresses, place_food_order and track_food_order. Keep price units configurable (rupees assumed) and tolerate number-or-string amounts. The cart cap ₹1000 and min ₹99 grocery cart are worth encoding in the mock.
- **Localhost vs deployed:** `http://localhost` works for the OAuth flow and for steps 1–5 of the quickstart without approval (per developer page; real calls still require a Swiggy login). A deployed app needs an HTTPS redirect URI allowlisted by Swiggy, plus approval for production. The docs also say redirect details are allowlisted during application review, so **a demo on localhost is possible; a hosted demo needs Swiggy to allowlist the URL first.**
- **UI constraints from the docs:** show "Powered by Swiggy/Instamart/Dineout" badges with results, cart, order and tracking. Ask for explicit confirmation before `place_food_order`/`checkout`/`book_table`. Don't auto-retry these. Use the Swiggy app/customer care for cancellations. Honour the ₹1000 cap in v1 Builders Club orders. Poll tracking ≥10 s. Veg/non-veg: `search_menu.vegFilter=1` filters veg only (no non-veg-only filter, so filter client-side on `isVeg`); `search_restaurants` returns a `veg` flag per restaurant.
- **Fit for the student meal-plan app:** Swiggy MCP has no subscription, scheduled-delivery or credit concept, and no documented way to schedule an order for a future time. Subscription logic, credit rollover and the 2-hour cancel window must live in our own backend. Swiggy calls are only for real on-demand ordering. Scheduling: NOT DOCUMENTED.
