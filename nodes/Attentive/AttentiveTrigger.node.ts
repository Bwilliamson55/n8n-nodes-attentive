import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	IHttpRequestOptions,
} from 'n8n-workflow';

export class AttentiveTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Attentive Trigger',
		name: 'attentiveTrigger',
		icon: 'file:attentive.svg',
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["eventType"]}}',
		description: 'Starts a workflow when an Attentive event occurs (subscribe, unsubscribe, message sent, etc.)',
		defaults: { name: 'Attentive Trigger' },
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'attentiveApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Event Type',
				name: 'eventType',
				type: 'options',
				required: true,
				default: 'sms.subscribed',
				options: [
					{
						name: 'SMS Subscribed',
						value: 'sms.subscribed',
						description: 'A new subscriber opted in to SMS',
					},
					{
						name: 'SMS Sent',
						value: 'sms.sent',
						description: 'An SMS message was sent',
					},
					{
						name: 'SMS Link Click',
						value: 'sms.message_link_click',
						description: 'Someone clicked a link in an SMS',
					},
					{
						name: 'Email Subscribed',
						value: 'email.subscribed',
						description: 'A new subscriber opted in to email',
					},
					{
						name: 'Email Unsubscribed',
						value: 'email.unsubscribed',
						description: 'A subscriber opted out of email',
					},
					{
						name: 'Email Link Click',
						value: 'email.message_link_click',
						description: 'Someone clicked a link in an email',
					},
					{
						name: 'Email Opened',
						value: 'email.opened',
						description: 'An email was opened',
					},
					{
						name: 'Custom Attribute Set',
						value: 'custom_attribute.set',
						description: 'A custom attribute was updated on a subscriber',
					},
				],
				description: 'The Attentive event that triggers this workflow',
			},
			{
				displayName: 'Account',
				name: 'account',
				type: 'string',
				default: '',
				description:
					'Which account to use from the credential\'s Account Map. Leave blank for the default API key.',
			},
			{
				displayName: 'API Key Override',
				name: 'apiKeyOverride',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description:
					'If set, this key is used instead of the credential or account map',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const eventType = this.getNodeParameter('eventType') as string;

				if (!webhookData.webhookId) return false;

				try {
					const apiKey = await resolveKeyFromHook(this);
					const response = await this.helpers.httpRequest({
						method: 'GET',
						url: 'https://api.attentivemobile.com/v1/webhooks',
						headers: {
							Authorization: `Bearer ${apiKey}`,
							'Content-Type': 'application/json',
						},
						json: true,
					} as IHttpRequestOptions);

					const webhooks = (response as IDataObject)?.webhooks as IDataObject[] ||
						(Array.isArray(response) ? response : []);

					for (const wh of webhooks) {
						if (
							wh.callbackUrl === webhookUrl &&
							wh.eventType === eventType
						) {
							webhookData.webhookId = wh.id || wh.webhookId;
							return true;
						}
					}
				} catch {
					// If we can't check, assume it doesn't exist
				}

				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default');
				const eventType = this.getNodeParameter('eventType') as string;
				const apiKey = await resolveKeyFromHook(this);

				const body: IDataObject = {
					callbackUrl: webhookUrl,
					eventType,
					status: 'ACTIVE',
				};

				try {
					const response = await this.helpers.httpRequest({
						method: 'POST',
						url: 'https://api.attentivemobile.com/v1/webhooks',
						headers: {
							Authorization: `Bearer ${apiKey}`,
							'Content-Type': 'application/json',
						},
						body,
						json: true,
					} as IHttpRequestOptions) as IDataObject;

					const webhookData = this.getWorkflowStaticData('node');
					webhookData.webhookId = response.id || response.webhookId;
					return true;
				} catch (error: any) {
					// If webhook already exists for this URL+event, that's fine
					if (error.statusCode === 409 || error.message?.includes('already exists')) {
						return true;
					}
					throw error;
				}
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookId = webhookData.webhookId as string;

				if (!webhookId) return true;

				try {
					const apiKey = await resolveKeyFromHook(this);
					await this.helpers.httpRequest({
						method: 'DELETE',
						url: `https://api.attentivemobile.com/v1/webhooks/${webhookId}`,
						headers: {
							Authorization: `Bearer ${apiKey}`,
							'Content-Type': 'application/json',
						},
						json: true,
						ignoreHttpStatusErrors: true,
					} as IHttpRequestOptions);
				} catch {
					// Best effort cleanup
				}

				delete webhookData.webhookId;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const bodyData = this.getBodyData() as IDataObject;

		return {
			workflowData: [
				this.helpers.returnJsonArray(bodyData),
			],
		};
	}
}

/**
 * Resolve the API key from credentials, respecting account map and override.
 * Simplified version for hook functions which have a different interface than execute.
 */
async function resolveKeyFromHook(hookFn: IHookFunctions): Promise<string> {
	const credentials = await hookFn.getCredentials('attentiveApi');

	let override = '';
	try {
		override = hookFn.getNodeParameter('apiKeyOverride', '') as string;
	} catch { /* parameter may not exist */ }

	if (override) return override;

	let account = '';
	try {
		account = hookFn.getNodeParameter('account', '') as string;
	} catch { /* parameter may not exist */ }

	if (account && credentials.accountMap) {
		try {
			const map: Record<string, string> =
				typeof credentials.accountMap === 'string'
					? JSON.parse(credentials.accountMap as string)
					: (credentials.accountMap as Record<string, string>);
			const key = map[account] || map[account.toLowerCase()];
			if (key) return key;
		} catch { /* invalid JSON, fall through */ }
	}

	return credentials.apiKey as string;
}
