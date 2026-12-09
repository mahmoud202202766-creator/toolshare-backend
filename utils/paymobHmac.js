
const crypto = require("crypto");

const verifyPaymobHmac = (transaction, receivedHmac) => {
  const secret = process.env.PAYMOB_HMAC_SECRET;

  if (
    !transaction ||
    typeof receivedHmac !== "string" ||
    !/^[a-fA-F0-9]{128}$/.test(receivedHmac) ||
    !secret
  ) {
    return false;
  }

  const fields = [
    transaction.amount_cents,
    transaction.created_at,
    transaction.currency,
    transaction.error_occured,
    transaction.has_parent_transaction,
    transaction.id,
    transaction.integration_id,
    transaction.is_3d_secure,
    transaction.is_auth,
    transaction.is_capture,
    transaction.is_refunded,
    transaction.is_standalone_payment,
    transaction.is_voided,
    transaction.order?.id,
    transaction.owner,
    transaction.pending,
    transaction.source_data?.pan,
    transaction.source_data?.sub_type,
    transaction.source_data?.type,
    transaction.success,
  ];

  if (fields.some((field) => field === undefined || field === null)) {
    return false;
  }

  // Preserve the original case of string values.
  // Boolean values become lowercase "true" / "false".
  const concatenatedString = fields
    .map((field) => String(field))
    .join("");

  const calculatedHmac = crypto
    .createHmac("sha512", secret)
    .update(concatenatedString)
    .digest("hex");

  const calculatedBuffer = Buffer.from(calculatedHmac, "hex");
  const receivedBuffer = Buffer.from(receivedHmac, "hex");

  if (calculatedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    calculatedBuffer,
    receivedBuffer
  );
};

module.exports = verifyPaymobHmac;
