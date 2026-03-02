import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
} from 'n8n-workflow';

import {
	attentiveApiRequest,
	attentiveApiRequestFullResponse,
	buildUserObject,
	buildUserObjectExclusive,
	flattenToBasicTypes,
	formatPhoneE164,
	parseJsonParam,
} from './helpers';

import { subscriberOperations, subscriberFields } from './SubscriberDescription';
import { customEventOperations, customEventFields } from './CustomEventDescription';
import { attributeOperations, attributeFields } from './AttributeDescription';
import { ecommerceOperations, ecommerceFields } from './EcommerceDescription';
import { identityOperations, identityFields } from './IdentityDescription';
import { webhookOperations, webhookFields } from './WebhookDescription';
import { accountOperations, accountFields } from './AccountDescription';
import {
	userPropertiesOperations,
	userPropertiesFields,
} from './UserPropertiesDescription';

export class Attentive implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Attentive',
		name: 'attentive',
		icon: 'file:attentive.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Manage Attentive subscribers, fire custom events, sync attributes, and track ecommerce — with multi-account support built in',
		defaults: { name: 'Attentive' },
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'attentiveApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Subscriber', value: 'subscriber' },
					{ name: 'Custom Event', value: 'customEvent' },
					{ name: 'Custom Attribute', value: 'customAttribute' },
					{ name: 'eCommerce Event', value: 'ecommerceEvent' },
					{ name: 'Identity', value: 'identity' },
					{ name: 'Webhook', value: 'webhook' },
					{ name: 'Account', value: 'account' },
					{ name: 'User Properties (V2)', value: 'userProperties' },
				],
				default: 'subscriber',
			},
			...subscriberOperations,
			...customEventOperations,
			...attributeOperations,
			...ecommerceOperations,
			...identityOperations,
			...webhookOperations,
			...accountOperations,
			...userPropertiesOperations,
			...subscriberFields,
			...customEventFields,
			...attributeFields,
			...ecommerceFields,
			...identityFields,
			...webhookFields,
			...accountFields,
			...userPropertiesFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const itemCount = Math.max(items.length, 1);

		for (let i = 0; i < itemCount; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;

				let responseData: any;

				// ----------------------------------------------------------------
				// Subscriber
				// ----------------------------------------------------------------
				if (resource === 'subscriber') {
					if (operation === 'subscribe') {
						responseData = await executeSubscribe(this, i);
					} else if (operation === 'getEligibility') {
						responseData = await executeGetEligibility(this, i);
					} else if (operation === 'unsubscribe') {
						responseData = await executeUnsubscribe(this, i);
					}
				}

				// ----------------------------------------------------------------
				// Custom Event
				// ----------------------------------------------------------------
				else if (resource === 'customEvent') {
					if (operation === 'send') {
						responseData = await executeSendCustomEvent(this, i);
					}
				}

				// ----------------------------------------------------------------
				// Custom Attribute
				// ----------------------------------------------------------------
				else if (resource === 'customAttribute') {
					if (operation === 'set') {
						responseData = await executeSetAttribute(this, i);
					} else if (operation === 'get') {
						responseData = await executeGetAttribute(this, i);
					}
				}

				// ----------------------------------------------------------------
				// eCommerce Event
				// ----------------------------------------------------------------
				else if (resource === 'ecommerceEvent') {
					responseData = await executeEcommerceEvent(this, i, operation);
				}

				// ----------------------------------------------------------------
				// Identity
				// ----------------------------------------------------------------
				else if (resource === 'identity') {
					if (operation === 'associate') {
						responseData = await executeIdentityAssociate(this, i);
					}
				}

				// ----------------------------------------------------------------
				// Webhook
				// ----------------------------------------------------------------
				else if (resource === 'webhook') {
					responseData = await executeWebhook(this, i, operation);
				}

				// ----------------------------------------------------------------
				// Account
				// ----------------------------------------------------------------
				else if (resource === 'account') {
					if (operation === 'getInfo') {
					responseData = await attentiveApiRequest(this, 'GET', '/v2/me', i);
				}
			}

			// ----------------------------------------------------------------
			// User Properties (V2)
			// ----------------------------------------------------------------
			else if (resource === 'userProperties') {
				if (operation === 'upsert') {
					responseData = await executeUserPropertiesUpsert(this, i);
					}
				}

				if (responseData !== undefined) {
					const json = typeof responseData === 'object' ? responseData : { result: responseData };
					returnData.push({ json, pairedItem: { item: i } });
				}
			} catch (error: any) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message || String(error),
							statusCode: error.statusCode || error.response?.status,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}

// ============================================================================
// Operation handlers
// ============================================================================

async function executeSubscribe(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const user = buildUserObject(ef, i);
	const signUpSourceId = ef.getNodeParameter('signUpSourceId', i, '') as string;
	const subscriptionType = ef.getNodeParameter('subscriptionType', i, 'MARKETING') as string;
	const additionalFields = ef.getNodeParameter('additionalFields', i, {}) as IDataObject;

	const body: IDataObject = { user };

	if (signUpSourceId) {
		body.signUpSourceId = signUpSourceId;
	} else {
		body.subscriptionType = subscriptionType;
		body.locale = (additionalFields.locale as string) || 'en-US';
	}

	if (additionalFields.clientUserId || additionalFields.customIdentifiers) {
		const externalIdentifiers: IDataObject = {};
		if (additionalFields.clientUserId) {
			externalIdentifiers.clientUserId = additionalFields.clientUserId;
		}
		if (additionalFields.customIdentifiers) {
			externalIdentifiers.customIdentifiers = parseJsonParam(
				additionalFields.customIdentifiers as string,
			);
		}
		(user as IDataObject).externalIdentifiers = externalIdentifiers;
	}

	const resp = await attentiveApiRequestFullResponse(ef, 'POST', '/v1/subscriptions', i, body);
	return { statusCode: resp.statusCode, ...resp.body };
}

async function executeGetEligibility(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const email = ef.getNodeParameter('email', i, '') as string;
	const qs: IDataObject = {};
	if (email) qs.email = email;

	return attentiveApiRequest(ef, 'GET', '/v1/subscriptions', i, undefined, qs);
}

async function executeUnsubscribe(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const user = buildUserObject(ef, i);
	const unsubscribeFrom = ef.getNodeParameter('unsubscribeFrom', i, 'MARKETING_TEXT') as string;

	const body: IDataObject = { user };

	if (unsubscribeFrom !== 'all') {
		const [type, channel] = unsubscribeFrom.split('_');
		body.subscriptions = [{ type, channel }];
	}
	// "all" intentionally sends no subscriptions array → Attentive unsubs from everything

	const resp = await attentiveApiRequestFullResponse(
		ef, 'POST', '/v1/subscriptions/unsubscribe', i, body,
	);
	return { statusCode: resp.statusCode, ...resp.body };
}

async function executeSendCustomEvent(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const user = buildUserObject(ef, i);
	const eventType = ef.getNodeParameter('eventType', i) as string;
	const propertiesRaw = ef.getNodeParameter('properties', i, '{}') as string | IDataObject;
	const options = ef.getNodeParameter('options', i, {}) as IDataObject;

	let properties = parseJsonParam(propertiesRaw);
	if (options.flattenProperties !== false) {
		properties = flattenToBasicTypes(properties);
	}

	const body: IDataObject = { type: eventType, user, properties };

	if (options.mediaUrl) body.mediaUrl = options.mediaUrl;
	if (options.externalEventId) body.externalEventId = options.externalEventId;
	if (options.occurredAt) body.occurredAt = options.occurredAt;

	return attentiveApiRequest(ef, 'POST', '/v1/events/custom', i, body);
}

async function executeSetAttribute(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const user = buildUserObjectExclusive(ef, i);
	const propertiesRaw = ef.getNodeParameter('properties', i) as string | IDataObject;
	const properties = parseJsonParam(propertiesRaw);

	const body: IDataObject = { user, properties };
	return attentiveApiRequest(ef, 'POST', '/v1/attributes/custom', i, body);
}

async function executeGetAttribute(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const email = ef.getNodeParameter('email', i, '') as string;
	const phone = ef.getNodeParameter('phone', i, '') as string;

	const qs: IDataObject = {};
	if (email && phone) {
		throw new Error('Attentive attributes GET requires exactly one of email or phone, not both.');
	}
	if (email) qs.email = email;
	else if (phone) qs.phone = encodeURIComponent(formatPhoneE164(phone));

	return attentiveApiRequest(ef, 'GET', '/v1/attributes/custom', i, undefined, qs);
}

async function executeEcommerceEvent(
	ef: IExecuteFunctions,
	i: number,
	operation: string,
): Promise<IDataObject> {
	const user = buildUserObject(ef, i);
	const itemsRaw = ef.getNodeParameter('items', i) as string | IDataObject;
	const items = parseJsonParam(itemsRaw);
	const options = ef.getNodeParameter('options', i, {}) as IDataObject;

	const endpointMap: Record<string, string> = {
		productView: '/v1/events/ecommerce/product-view',
		addToCart: '/v1/events/ecommerce/add-to-cart',
		purchase: '/v1/events/ecommerce/purchase',
	};

	const body: IDataObject = { user, items };

	if (operation === 'purchase') {
		const orderId = ef.getNodeParameter('orderId', i, '') as string;
		if (orderId) body.externalEventId = orderId;
	}

	if (options.externalEventId) body.externalEventId = options.externalEventId;
	if (options.occurredAt) body.occurredAt = options.occurredAt;

	return attentiveApiRequest(ef, 'POST', endpointMap[operation], i, body);
}

async function executeIdentityAssociate(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const user = buildUserObject(ef, i);
	const clientUserId = ef.getNodeParameter('clientUserId', i, '') as string;
	const customIdentifiersRaw = ef.getNodeParameter('customIdentifiers', i, '[]') as string | IDataObject;

	const body: IDataObject = { user };
	if (clientUserId) body.clientUserId = clientUserId;

	const customIdentifiers = parseJsonParam(customIdentifiersRaw);
	if (Array.isArray(customIdentifiers) && customIdentifiers.length > 0) {
		body.customIdentifiers = customIdentifiers;
	}

	const resp = await attentiveApiRequestFullResponse(
		ef, 'POST', '/v1/identity-resolution/user-identifiers', i, body,
	);
	return { statusCode: resp.statusCode, ...resp.body };
}

async function executeWebhook(
	ef: IExecuteFunctions,
	i: number,
	operation: string,
): Promise<IDataObject> {
	if (operation === 'list') {
		return attentiveApiRequest(ef, 'GET', '/v1/webhooks', i);
	}

	if (operation === 'delete') {
		const webhookId = ef.getNodeParameter('webhookId', i) as string;
		const resp = await attentiveApiRequestFullResponse(
			ef, 'DELETE', `/v1/webhooks/${webhookId}`, i,
		);
		return { statusCode: resp.statusCode, deleted: true };
	}

	// create or update
	const callbackUrl = ef.getNodeParameter('callbackUrl', i) as string;
	const eventType = ef.getNodeParameter('webhookEventType', i) as string;
	const status = ef.getNodeParameter('webhookStatus', i, 'ACTIVE') as string;

	const body: IDataObject = {
		callbackUrl,
		eventType,
		status,
	};

	if (operation === 'create') {
		return attentiveApiRequest(ef, 'POST', '/v1/webhooks', i, body);
	}

	// update
	const webhookId = ef.getNodeParameter('webhookId', i) as string;
	return attentiveApiRequest(ef, 'PUT', `/v1/webhooks/${webhookId}`, i, body);
}

async function executeUserPropertiesUpsert(
	ef: IExecuteFunctions,
	i: number,
): Promise<IDataObject> {
	const email = ef.getNodeParameter('email', i, '') as string;
	const phone = ef.getNodeParameter('phone', i, '') as string;

	const identifiers: IDataObject = {};
	if (email) identifiers.email = email;
	if (phone) identifiers.phone = formatPhoneE164(phone);

	const identifiersAdditional = ef.getNodeParameter(
		'identifiers',
		i,
		{},
	) as IDataObject;

	if (identifiersAdditional.clientUserId) {
		identifiers.clientUserId = identifiersAdditional.clientUserId;
	}
	if (identifiersAdditional.shopifyId) {
		identifiers.shopifyId = identifiersAdditional.shopifyId;
	}
	if (identifiersAdditional.klaviyoId) {
		identifiers.klaviyoId = identifiersAdditional.klaviyoId;
	}
	if (identifiersAdditional.customIdentifiers) {
		identifiers.customIdentifiers = parseJsonParam(
			identifiersAdditional.customIdentifiers as string | IDataObject,
		);
	}

	const attributesRaw = ef.getNodeParameter(
		'attributes',
		i,
		'{}',
	) as string | IDataObject;
	const attributes = parseJsonParam(attributesRaw);

	const subscriptionsRaw = ef.getNodeParameter(
		'subscriptions',
		i,
		'[]',
	) as string | IDataObject;
	const subscriptions = parseJsonParam(subscriptionsRaw);

	const body: IDataObject = {};
	if (Object.keys(attributes).length > 0) {
		body.attributes = attributes;
	}
	if (Object.keys(identifiers).length > 0) {
		body.identifiers = identifiers;
	}
	if (Array.isArray(subscriptions) && subscriptions.length > 0) {
		body.subscriptions = subscriptions;
	}

	if (Object.keys(body).length === 0) {
		throw new Error(
			'At least one of attributes, identifiers, or subscriptions must be provided for User Properties (V2).',
		);
	}

	const resp = await attentiveApiRequestFullResponse(
		ef,
		'POST',
		'/v2/user/attributes',
		i,
		body,
	);

	return { statusCode: resp.statusCode, ...resp.body };
}
