class LiveChatPlugin {
	constructor (API, name, config) {
		this.API = API;
		this.name = name;
		this.config = config || {};
	}

	addInsertions () {
		this.API.addInsertion('publiiFooter', this.addScript, 1, this);
	}

	addScript (rendererInstance) {
		if (!this.shouldRender(rendererInstance)) {
			return '';
		}

		const licenseNumber = this.getLicenseNumber();

		if (!licenseNumber) {
			return '';
		}

		const consent = this.getConsentConfiguration(rendererInstance);

		if (!consent) {
			return '';
		}

		const scriptType = consent.mode === 'block'
			? `gdpr-blocker/${consent.group}`
			: 'text/javascript';
		const fallbackText = this.escapeHTML(this.getFallbackText());

		return `
			<!-- Start of LiveChat Integration v2.0.0 -->
			<script type="${scriptType}">
				window.__lc = window.__lc || {};
				window.__lc.license = ${licenseNumber};
				;(function(n,t,c){function i(n){return e._h?e._h.apply(null,n):e._q.push(n)}var e={_q:[],_h:null,_v:"2.0",on:function(){i(["on",c.call(arguments)])},once:function(){i(["once",c.call(arguments)])},off:function(){i(["off",c.call(arguments)])},get:function(){if(!e._h)throw new Error("[LiveChatWidget] You can't use getters before load.");return i(["get",c.call(arguments)])},call:function(){i(["call",c.call(arguments)])},init:function(){var n=t.createElement("script");n.async=!0,n.type="text/javascript",n.src="https://cdn.livechatinc.com/tracking.js",t.head.appendChild(n)}};!n.__lc.asyncInit&&e.init(),n.LiveChatWidget=n.LiveChatWidget||e}(window,document,[].slice))
			</script>
			<noscript><a href="https://www.livechat.com/chat-with/${licenseNumber}/" rel="nofollow">${fallbackText}</a>, powered by <a href="https://www.livechat.com/?welcome" rel="noopener nofollow" target="_blank">LiveChat</a></noscript>
			<!-- End of LiveChat Integration -->
		`;
	}

	shouldRender (rendererInstance) {
		return !rendererInstance || !rendererInstance.previewMode || this.config.previewMode === true;
	}

	getLicenseNumber () {
		const value = this.getString(this.config.licenseNumber);

		if (!/^\d+$/.test(value)) {
			return '';
		}

		const licenseNumber = Number(value);

		return Number.isSafeInteger(licenseNumber) && licenseNumber > 0
			? String(licenseNumber)
			: '';
	}

	getFallbackText () {
		const fallbackText = this.getString(this.config.textFallback);

		if (
			!fallbackText ||
			fallbackText.length > 200 ||
			/[\u0000-\u001F\u007F]/.test(fallbackText)
		) {
			return 'Chat with us';
		}

		return fallbackText;
	}

	getConsentConfiguration (rendererInstance) {
		if (this.config.cookieBannerIntegration !== true) {
			return { mode: 'none', group: '' };
		}

		const configuration = this.getCookieBannerConfiguration(rendererInstance);
		const group = this.getCookieBannerGroup();

		if (!configuration || !group || !this.cookieGroupExists(configuration, group)) {
			return null;
		}

		return { mode: 'block', group };
	}

	getCookieBannerConfiguration (rendererInstance) {
		const siteConfig = rendererInstance && rendererInstance.siteConfig;
		const advanced = siteConfig && siteConfig.advanced;
		const configuration = advanced && advanced.gdpr;

		if (
			!configuration ||
			configuration.enabled !== true ||
			configuration.allowAdvancedConfiguration !== true ||
			!Array.isArray(configuration.groups)
		) {
			return null;
		}

		return configuration;
	}

	cookieGroupExists (configuration, group) {
		return configuration.groups.some(item => {
			return item && this.getString(item.id) === group;
		});
	}

	getCookieBannerGroup () {
		const group = this.getString(this.config.cookieBannerGroup);

		return /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(group) ? group : '';
	}

	getString (value) {
		if (typeof value === 'string' || typeof value === 'number') {
			return String(value).trim();
		}

		return '';
	}

	escapeHTML (value) {
		return String(value)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}
}

module.exports = LiveChatPlugin;
