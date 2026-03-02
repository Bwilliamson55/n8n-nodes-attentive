import type {
	IExecuteFunctions,
	IHttpRequestOptions,
	IDataObject,
} from 'n8n-workflow';

const BASE_URL = 'https://api.attentivemobile.com';

/**
 * Resolve the API key for the current request. Checks:
 * 1. Explicit apiKeyOverride parameter (highest priority)
 * 2. Account map lookup via the "account" parameter
 * 3. Default apiKey from credential
 */
export async function resolveApiKey(
	ef: IExecuteFunctions,
	itemIndex: number,
): Promise<string> {
	const credentials = await ef.getCredentials('attentiveApi');

	const override = ef.getNodeParameter('apiKeyOverride', itemIndex, '') as string;
	if (override) return override;

	const account = ef.getNodeParameter('account', itemIndex, '') as string;
	if (account && credentials.accountMap) {
		try {
			const map: Record<string, string> =
				typeof credentials.accountMap === 'string'
					? JSON.parse(credentials.accountMap as string)
					: (credentials.accountMap as Record<string, string>);
			const key = map[account] || map[account.toLowerCase()];
			if (key) return key;
		} catch {
			// Invalid JSON in accountMap — fall through to default
		}
	}

	return credentials.apiKey as string;
}

/**
 * Make an authenticated request to the Attentive API.
 */
export async function attentiveApiRequest(
	ef: IExecuteFunctions,
	method: string,
	endpoint: string,
	itemIndex: number,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<any> {
	const apiKey = await resolveApiKey(ef, itemIndex);

	const options: IHttpRequestOptions = {
		method: method as IHttpRequestOptions['method'],
		url: `${BASE_URL}${endpoint}`,
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		json: true,
	};

	if (body && Object.keys(body).length > 0) {
		options.body = body;
	}

	if (qs && Object.keys(qs).length > 0) {
		options.qs = qs;
	}

	const response = await ef.helpers.httpRequest(options);

	// Log rate-limit warnings
	if (response?.headers) {
		const remaining = response.headers['x-ratelimit-remaining'];
		if (remaining !== undefined && Number(remaining) < 10) {
			console.warn(
				`[Attentive] Rate limit warning: ${remaining} requests remaining`,
			);
		}
	}

	return response;
}

/**
 * Make a request and return the full response (status + body + headers)
 * for operations where we need to inspect status codes.
 */
export async function attentiveApiRequestFullResponse(
	ef: IExecuteFunctions,
	method: string,
	endpoint: string,
	itemIndex: number,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<{ statusCode: number; body: any; headers: IDataObject }> {
	const apiKey = await resolveApiKey(ef, itemIndex);

	const options: IHttpRequestOptions = {
		method: method as IHttpRequestOptions['method'],
		url: `${BASE_URL}${endpoint}`,
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		json: true,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	if (body && Object.keys(body).length > 0) {
		options.body = body;
	}

	if (qs && Object.keys(qs).length > 0) {
		options.qs = qs;
	}

	const response = await ef.helpers.httpRequest(options);
	return response as unknown as { statusCode: number; body: any; headers: IDataObject };
}

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

/**
 * Normalize a phone number to E.164 format (+1XXXXXXXXXX).
 * Strips spaces, dashes, parens, dots. Prepends +1 for 10-digit US numbers.
 */
export function formatPhoneE164(phone: string): string {
	let cleaned = phone.replace(/[\s\-().]+/g, '');

	if (cleaned.startsWith('+')) return cleaned;

	// Strip leading 1 for US numbers if 11 digits
	if (cleaned.length === 11 && cleaned.startsWith('1')) {
		cleaned = cleaned.slice(1);
	}

	// 10-digit US number — prepend +1
	if (cleaned.length === 10) {
		return `+1${cleaned}`;
	}

	// Already has country code but missing +
	return `+${cleaned}`;
}

/**
 * Flatten an object's values to basic types (string/number/boolean).
 * Arrays and objects are JSON.stringify'd.
 * Required for the custom events API which rejects nested structures.
 */
export function flattenToBasicTypes(obj: IDataObject): IDataObject {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(obj)) {
		if (value === null || value === undefined) continue;
		if (
			typeof value === 'string' ||
			typeof value === 'number' ||
			typeof value === 'boolean'
		) {
			result[key] = value;
		} else {
			result[key] = JSON.stringify(value);
		}
	}
	return result;
}

/**
 * Build a user identifier object from email/phone params.
 * Formats phone to E.164 if provided.
 */
export function buildUserObject(
	ef: IExecuteFunctions,
	itemIndex: number,
): IDataObject {
	const user: IDataObject = {};

	const email = ef.getNodeParameter('email', itemIndex, '') as string;
	const phone = ef.getNodeParameter('phone', itemIndex, '') as string;

	if (email) user.email = email;
	if (phone) user.phone = formatPhoneE164(phone);

	return user;
}

/**
 * Build a user identifier, enforcing that exactly one of email/phone is present.
 * Used for the custom attributes API which rejects requests with both.
 */
export function buildUserObjectExclusive(
	ef: IExecuteFunctions,
	itemIndex: number,
): IDataObject {
	const email = ef.getNodeParameter('email', itemIndex, '') as string;
	const phone = ef.getNodeParameter('phone', itemIndex, '') as string;

	if (email && phone) {
		throw new Error(
			'Attentive custom attributes API requires exactly one of email or phone, not both.',
		);
	}
	if (!email && !phone) {
		throw new Error(
			'Attentive custom attributes API requires either email or phone.',
		);
	}

	const user: IDataObject = {};
	if (email) user.email = email;
	if (phone) user.phone = formatPhoneE164(phone);
	return user;
}

/**
 * Parse a JSON string parameter, returning an empty object on failure.
 */
export function parseJsonParam(value: string | IDataObject): IDataObject {
	if (typeof value === 'object') return value;
	try {
		return JSON.parse(value) as IDataObject;
	} catch {
		throw new Error(`Invalid JSON: ${value}`);
	}
}

// Common fields reused across multiple resources
export const accountField = {
	displayName: 'Account',
	name: 'account',
	type: 'string' as const,
	default: '',
	description:
		'Which account to use from the credential\'s Account Map (e.g. "us", "uk"). Leave blank to use the default API key. Supports expressions.',
};

export const apiKeyOverrideField = {
	displayName: 'API Key Override',
	name: 'apiKeyOverride',
	type: 'string' as const,
	typeOptions: { password: true },
	default: '',
	description:
		'If set, this key is used instead of the credential or account map. Useful when the key comes from upstream data.',
};

export const emailField = {
	displayName: 'Email',
	name: 'email',
	type: 'string' as const,
	default: '',
	placeholder: 'user@example.com',
	description: 'Subscriber\'s email address',
};

export const phoneField = {
	displayName: 'Phone',
	name: 'phone',
	type: 'string' as const,
	default: '',
	placeholder: '+15551234567',
	description: 'Phone number — any common format works, it gets converted to E.164 automatically',
};
