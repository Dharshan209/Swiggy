import { run } from "../_lib";

export const dynamic = "force-dynamic";

export const GET = () => run(({ swiggy }) => swiggy.getAddresses());
